---
title: '[AWS] Why FQDN-based egress policies on EKS get blocked by DNS TTL'
description: 'On EKS Auto Mode a domain is plainly present in the ClusterNetworkPolicy DNS (FQDN) allow list, yet new connections to it start failing after a few seconds. The Network Policy Agent does not enforce on the domain -- it enforces on the resolved IPs written to an eBPF map, and those entries live exactly as long as the DNS response TTL. This covers how to confirm the expiry in the NPA log, what to do for each application shape, and how Cilium and Calico differ.'
date: 2026-12-07 22:00:00 +0900
categories:
  - AWS
  - Network
tags:
  - aws
  - eks
  - kubernetes
  - network
  - deep-dive
---

# The problem

New connections to a destination are blocked after some time, even though a DNS (FQDN) based rule allows the domain. The policy and the pod are unchanged, the domain is still in the allow list, and connections that are already established keep working.

The time at which blocking starts differs by destination and by attempt, so the failure rate is not consistent. It also does not match the authoritative TTL of the domain. If your application never resolves the domain again, the block is not intermittent and instead persists from the first expiration onward.

| Destination | Authoritative TTL of the domain | TTL the pod received | New connections blocked after |
|---|---|---|---|
| External REST API | 300 seconds | 19 seconds | 20 seconds |
| Aurora cluster endpoint | — | 5 seconds | 5 seconds |

# The cause — NPA enforces on resolved IPs, not on domain names

The Network Policy Agent (NPA) **enforces traffic against a list of resolved IPs, not a list of domain names, and that list of IPs is valid only for the TTL of the DNS response.**

NPA intercepts the DNS queries of the pod, writes the resolved IPs of allow listed domains into an eBPF map, and eBPF probes attached to the pod veth interface filter the actual traffic based on those IPs.

```plaintext
DNS query from the pod
  -> NPA dnsproxy checks the domain against the allow list
  -> resolved IP from the CoreDNS response is written to the eBPF map
       -> entry lifetime = response TTL
  -> pod opens a new connection to that IP
       present in the map (TTL valid)   ->  ACCEPT
       absent from the map (TTL expired) ->  DENY  ->  blocked
```

An IP written to the eBPF map is valid only for the TTL that CoreDNS returned in the response, and the entry is removed from the map when that time expires. The only trigger that updates the map is a DNS query that passes through the NPA dnsproxy. The actual connection does not update the map. As a result, if your application reuses an IP it already resolved without querying again, new connections made after the entry is removed are blocked because that IP is not in the map. This is independent of whether the domain remains in the allow list.

| Item | Detail |
|---|---|
| When it occurs | When your application opens a new socket after reusing a resolved IP for longer than the response TTL. For example, connection pool expansion, reconnection after idle, or a runtime with its own DNS cache connecting without querying again. |
| Symptom | With the same policy and the same pod, only new connections fail after some time. Connections that are already established are maintained. |
| Cause | The lifetime of the eBPF allow entry equals the DNS response TTL, and the application did not query again within that TTL. |
| What is enforced | The IP written in the eBPF map, not the domain name. eBPF has no knowledge of domains. |
| Where to fix | The DNS cache and re-resolution behavior of the application or runtime, or the rule type you apply to that destination |

This behavior is documented in steps 6 and 7 of **How does it work?** in [Use Network Policies with EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-net-pol.html).

> "The resolved IPs with TTL are returned in the response to the DNS request. These IPs are then written in an eBPF map which is used in the next step for IP layer enforcement."
>
> "... The validity of these IPs is based on the TTL retrieved from the External DNS Resolver (Amazon Route 53 Resolver)."

> The lifetime of the entry is the TTL that your application received at that moment, not the authoritative TTL of the domain. EKS manages the CoreDNS Corefile on EKS Auto Mode nodes, and the default Corefile included `cache 30` at the time of verification. This value acts as a cap on the cache TTL, so an authoritative TTL greater than 30 seconds is truncated to 30 seconds, and on a cache hit the remaining cache time is returned as the TTL. As a result, the entry lifetime for a domain with a 300 second authoritative TTL varies between 1 and 30 seconds.
{: .prompt-warning }

> Connections that are already established are maintained by conntrack and are not affected by this behavior. The timer of the eBPF entry (the DNS TTL) and the conntrack timer (a kernel timeout, 300 seconds by default on EKS Auto Mode) are independent of each other. The `Conntrack cleanup Delete` entries in the NPA log are not the cause of the block. They record the delayed cleanup of older connections that were established before the block.
{: .prompt-info }

> This is intended behavior rather than a defect. DNS based egress filtering is designed to tie the validity of an allowed IP to the TTL of the DNS response, and that design prevents a stale IP from remaining allowed after the addresses of the destination change. The trade-off is that the symptom described in this article appears when the client does not honor the TTL.
{: .prompt-warning }

# Resolution

## Confirm entry expiration in the NPA log

The Network Policy Agent log on the node shows both the time the domain was checked against the allow list and the lifetime of the entry written to the eBPF map. You can calculate the time of the block from these two values.

1\. Enable `networkPolicyEventLogs` in your NodeClass. For more information, see [Create a Node Class for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/create-node-class.html).

2\. Identify the instance ID of the node where the pod runs.

```bash
kubectl get pod <pod-name> -o wide
```

3\. Access the node with a debug container. EKS Auto Mode uses EC2 managed instances, which you cannot access directly, including by SSH.

```bash
kubectl debug node/i-0123456789abcdef0 -it --profile=sysadmin \
  --image=public.ecr.aws/amazonlinux/amazonlinux:2023
```

> The recommended way to retrieve node logs is the `NodeDiagnostic` resource. This procedure uses a debug container because you need to read the log live while the issue reproduces. For more information about both methods, see [Troubleshoot EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-troubleshoot.html).
{: .prompt-info }

4\. Filter the network policy log for the target domain or the resolved IP. This log is written to `/var/log/aws-routed-eni/network-policy-agent.log` on the node, and you access it from the debug container by prefixing the path with `/host`.

```bash
grep -E 'test-domain.example.com|203.0.113.10' \
  /host/var/log/aws-routed-eni/network-policy-agent.log
```

5\. Review the following two entries.

```json
{"level":"debug","caller":"dnsserver/server.go:384",
 "msg":"IPFilter: qname test-domain.example.com. , qtype A, allowed true"}

{"level":"debug","caller":"ipfilter/ipfilter.go:121",
 "msg":"writing IPs [{203.0.113.10 15}] and L4Rules [L4Rule{Protocol:TCP, Port:443, Priority:2100}]"}
```

`allowed true` confirms that the domain matched the allow list, which rules out a missing allow list entry as the cause. The number that follows the IP in the `writing IPs` entry is the lifetime of that entry in seconds. In the example above, the entry is removed 15 seconds after it was written.

6\. Compare the timestamp of the DENY entries for that destination in the flow log against the expiration time you calculated.

## Review how NPA enforces traffic

The following diagram shows how one DNS query and one connection are processed. The path that populates the map (1) is separate from the path that reads it (2).

![npa-fqdn-ttl](/diagrams/posts/npa-fqdn-ttl.en.svg)

**(1) DNS query** — This is the only path that populates the eBPF map. The actual connection does not update the map.

* **[1]** The queried domain is checked against the allow list, and only allowed queries are forwarded to CoreDNS.
* **[2]** An upstream query goes to the Route 53 Resolver only on a cache miss.
* **[3]** The resolved IP is written, and the lifetime of the entry equals the response TTL.

**(2) Actual traffic** — Enforcement is based on the IP written in the map, not the domain name.

* **[4]** The destination IP of the packet is looked up in the map. If it is absent, the SYN is dropped and the connection is blocked.

The list of domains in your policy and the list of IPs in the eBPF map are controls at different layers.

| Control | Where you configure it | What it applies to | Effect on blocking |
|---|---|---|---|
| List of domains | The DNS (FQDN) based rule in your policy | Which DNS queries pass and have their results written to the map | Determines which IPs can enter the map. It does not determine how long those IPs remain valid. |
| IP entries in the eBPF map | Generated automatically by NPA from DNS responses | Whether the destination IP of an actual packet passes | Determines whether a new connection is allowed. The lifetime is the response TTL. |

Because the two layers are independent, broadening the list of domains alone does not resolve this issue. Even when the domain is in the allow list, new connections are blocked while the IP entry for that domain is expired.

The only thing that determines expiration is when your application queries again. To confirm this, hold the policy, the pod, and the destination constant, and change only the re-resolution behavior.

| # | Loop target | Re-resolution | eBPF map | Result |
|---|---|---|---|---|
| 1 | FQDN, no application cache | On every connection | Updated | No blocking throughout |
| 2 | Fixed resolved IP | None | Not updated | Blocked throughout after the first entry expires |
| 3 | FQDN, application cache fixed at 30 seconds | Every 30 seconds | Updated late | Intermittent blocking |

All three cases use the same policy and the same domain. Only the re-resolution behavior differs, which confirms that this behavior determines whether traffic is blocked.

## Choose the response that matches your application

Only configurations that keep or pin IPs on their own terms rather than following the DNS TTL they received are affected. This is not related to whether you developed the application yourself.

| Application or runtime configuration | Response |
|---|---|
| You can use an API that exposes the TTL. | Keep the FQDN rule and configure the application to read the TTL of the response and resolve again at that point. This is the most reliable approach. |
| You can remove the DNS cache on the application side. | Remove the cache and delegate DNS caching to CoreDNS on the node. The TTL mismatch between the cache and the entry then cannot occur. |
| The application resolves once at startup and pins the IP. | Configure it to resolve the domain again for each connection. Depending on the runtime or proxy, a separate setting might be required to force re-resolution, so check the documentation for that product. |
| The runtime ignores the response TTL and caches on its own fixed interval. | An FQDN rule alone cannot be operated reliably. If you cannot remove the cache, move that destination to an IP (CIDR) based rule. |
| The application specifies or stores resolved IPs directly. | No DNS query is involved, so the map is not updated. Move to an IP (CIDR) based rule. |
| The DNS TTL of the destination is fixed to a short value. | You cannot adjust it, so move to an IP (CIDR) based rule. Aurora and RDS endpoints fall into this category. |

Shortening the cache to a fixed interval is a mitigation rather than a complete resolution. When CoreDNS momentarily returns a shorter TTL, the fixed interval again becomes longer than the entry lifetime and intermittent blocking remains.

> Caching on a fixed value is a design choice rather than a defect. For example, Bun caches for 30 seconds by default regardless of the response TTL because the system API (`getaddrinfo`) does not expose the TTL, and you can adjust the interval with the `BUN_CONFIG_DNS_TIME_TO_LIVE_SECONDS` environment variable. Because that value is also a fixed interval, the limitation above still applies. For more information, see [Bun DNS](https://bun.sh/docs/api/dns).
{: .prompt-info }

The last two rows of the table above, where you can adjust neither the application nor the destination, are the typical cases to move to an IP (CIDR) based rule. Amazon Aurora and Amazon RDS endpoints are an example of a destination whose TTL is fixed to a short value. These endpoints use very short TTLs for fast failover, and [Best practices with Amazon Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.BestPractices.html) recommends keeping the client DNS cache TTL to less than 30 seconds. You cannot change this value, so configuring your application to keep up with that interval is not practical.

If the destination is a resource inside your VPC, allow the CIDR of its subnets in your egress rule. The following example allows the range of the DB subnets.

```yaml
  egress:
    - action: Accept
      name: allow-db-subnet-cidr
      to:
        - networks: ["10.0.16.0/20"]
      ports:
        - portNumber: { protocol: TCP, port: 5432 }
```

**Verify your change.**

1. Let your application connect to the destination repeatedly and observe past the time at which blocking previously started.
2. Confirm that `writing IPs` entries in the NPA log are recorded repeatedly within the lifetime of the previous entry. The interval between entries must be shorter than the lifetime of each entry.
3. Confirm that DENY entries for that destination no longer appear in the flow log.
4. For destinations you moved to an IP (CIDR) based rule, confirm that connections are maintained in the NPA log without DNS queries.

# Scope in which FQDN rules can be operated

DNS based rules work on the premise that the client honors the TTL of the DNS response. The recommended configuration is to use FQDN rules for destinations that meet this premise and IP (CIDR) based rules for destinations that do not, matching the rule type to the characteristics of each destination.

The dependency on the TTL is not specific to EKS. Recording the resolved IPs and tying their validity to the response TTL is the same structure in Cilium and Calico, which provide DNS based egress filtering the same way. What differs is whether they provide a setting to mitigate this when the application does not honor the TTL.

| | Validity period of allowed IPs | Mitigation setting |
|---|---|---|
| EKS Auto Mode (NPA) | DNS response TTL | Not provided. |
| Cilium (`toFQDNs`) | DNS response TTL | `--tofqdns-min-ttl` sets a lower bound on the TTL, and `--tofqdns-idle-connection-grace-period` grants a grace period to idle connections. |
| Calico Enterprise / Cloud | Advertised TTL | `DNSExtraTTL` sets extra time to keep entries in addition to the advertised TTL. This setting is not available in OSS Calico. |

At this time, NPA does not provide an option to guarantee a minimum validity period for eBPF entries or to adjust it independently of the response TTL. As a result, when the response TTL is short and your application queries again less frequently than that, you cannot absorb the resulting window of blocking through a policy side setting.

You also cannot adjust the CoreDNS `cache` value on EKS Auto Mode. CoreDNS on Auto Mode runs as a system service on each node rather than as a traditional CoreDNS Deployment, so there is no path to adjust it through the `configurationValues` of the add-on or through a ConfigMap. For more information, see **CoreDNS considerations** in [Learn about VPC Networking and Load Balancing in EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-networking.html). Even in an environment where you can increase the value, the TTL that CoreDNS returns is capped by the authoritative TTL of the target domain, so the dependency on the TTL of external domains is not removed.

As a result, you cannot expect to operate reliably with FQDN rules alone for destinations where you cannot guarantee that the application honors the TTL. Manage those destinations with IP (CIDR) based rules.

# Other things to check

* Keeping connections alive with connection keep-alive or the min-idle setting of a connection pool helps only as a supplement. It is effective for connections that are already established, but the same constraint applies when the pool expands or reconnects and opens a new socket.
* Always allow 53/UDP and 53/TCP egress to the CoreDNS IP in your policy. Without this rule, DNS itself fails and appears as a separate issue. The CoreDNS IP is the `.10` address of the cluster service CIDR and is fixed for the life of the cluster.
* In a cluster with both Auto Mode and non-Auto Mode nodes, DNS based rules are effective only on Auto Mode nodes. Confirm which nodes your workload is scheduled on.
* Before you move to an IP (CIDR) based rule, confirm that the IP range of the destination is stable. This approach is not suitable for destinations whose ranges change.
* Enabling `networkPolicyEventLogs` writes flow logs on the node. After you finish your investigation, review the setting with log volume in mind.

# References

- [Use Network Policies with EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-net-pol.html)
- [Learn about VPC Networking and Load Balancing in EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-networking.html)
- [Troubleshooting Kubernetes network policies for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/network-policies-troubleshooting.html)
- [Create a Node Class for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/create-node-class.html)
- [Troubleshoot EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-troubleshoot.html)
- [Best practices with Amazon Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.BestPractices.html)
