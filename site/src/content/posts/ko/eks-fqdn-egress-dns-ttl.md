---
title: '[AWS] EKS FQDN 기반 Egress 정책이 DNS TTL 때문에 막히는 이유'
description: 'EKS Auto Mode에서 ClusterNetworkPolicy의 DNS(FQDN) 규칙으로 분명히 허용한 도메인인데도 일정 시간이 지나면 신규 연결이 차단됩니다. Network Policy Agent가 판정하는 것은 도메인이 아니라 eBPF 맵에 기록된 해석된 IP이고, 그 엔트리의 수명이 DNS 응답 TTL이기 때문입니다. NPA 로그에서 만료를 확인하는 방법, 애플리케이션 구조별 대응, 그리고 Cilium·Calico와의 차이를 정리했습니다.'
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

# 문제

DNS(FQDN) 기반 규칙으로 egress를 허용한 도메인인데도, 일정 시간이 지나면 그 목적지로의 신규 연결이 차단됩니다. 정책과 파드는 변경되지 않았고 도메인은 계속 허용 목록에 있으며, 이미 맺어진 연결은 정상 동작합니다.

차단이 시작되는 시점은 목적지마다, 시도마다 달라 실패율이 일정하지 않습니다. 도메인의 권위(authoritative) TTL과도 일치하지 않습니다.

| 목적지 | 도메인의 권위 TTL | 파드가 받은 TTL | 신규 연결 차단 시작 |
|---|---|---|---|
| 외부 REST API | 300초 | 19초 | 20초 |
| Aurora 클러스터 엔드포인트 | — | 5초 | 5초 |

# 원인 — NPA는 도메인이 아니라 해석된 IP로 판정한다

Network Policy Agent(NPA)는 **도메인 이름의 목록이 아니라 해석된 IP의 목록으로 트래픽을 판정하며, 그 IP 목록은 DNS 응답의 TTL 동안만 유효**합니다.

NPA는 파드의 DNS 질의를 가로채 허용된 도메인의 해석된 IP를 eBPF 맵에 기록하고, 파드 veth에 부착된 eBPF probe가 그 IP를 기준으로 실제 트래픽을 필터링합니다.

```plaintext
파드의 DNS 질의
  -> NPA dnsproxy 가 도메인을 허용 목록과 대조
  -> CoreDNS 응답의 resolved IP 를 eBPF 맵에 기록  ->  엔트리 수명 = 응답 TTL
  -> 파드가 그 IP 로 신규 연결
       맵에 있음 (TTL 유효)  ->  ACCEPT
       맵에 없음 (TTL 만료)  ->  DENY  ->  차단
```

eBPF 맵에 기록된 IP는 CoreDNS가 응답에 실어 내려준 TTL 동안만 유효하며, 이 시간이 만료되면 맵에서 제거됩니다. 맵을 갱신하는 유일한 트리거는 NPA dnsproxy를 통과하는 DNS 질의이고, 실제 연결은 맵을 갱신하지 않습니다. 따라서 애플리케이션이 이미 해석한 IP를 재질의 없이 재사용하면, 엔트리가 제거된 시점 이후의 신규 연결은 해당 IP가 맵에 없으므로 차단됩니다. 도메인이 허용 목록에 남아 있는지와는 무관합니다.

| 항목 | 내용 |
|---|---|
| 발생 시점 | 애플리케이션이 해석한 IP를 응답 TTL보다 오래 재사용한 뒤 새 소켓을 열 때. 예를 들어 커넥션 풀 확장, idle 후 재연결, 자체 DNS 캐시를 가진 런타임에서 재질의 없이 연결하는 경우입니다. |
| 증상 | 동일한 정책·동일한 파드에서 일정 시간 후 신규 연결만 실패합니다. 이미 established된 연결은 유지됩니다. |
| 원인 | eBPF 허용 엔트리의 수명이 DNS 응답 TTL과 동일하며, 애플리케이션이 그 TTL 이내에 재질의하지 않았습니다. |
| 판정 기준 | 도메인 이름이 아니라 eBPF 맵에 기록된 IP입니다. eBPF는 도메인을 알지 못합니다. |
| 수정할 곳 | 애플리케이션(또는 런타임)의 DNS 캐시·재해석 동작, 또는 해당 목적지에 적용하는 규칙 유형 |

이 동작은 [Use Network Policies with EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-net-pol.html)의 **How does it work?** 6~7단계에 명시되어 있습니다.

> "The resolved IPs with TTL are returned in the response to the DNS request. These IPs are then written in an eBPF map which is used in the next step for IP layer enforcement."
>
> "... The validity of these IPs is based on the TTL retrieved from the External DNS Resolver (Amazon Route 53 Resolver)."

> 엔트리의 수명은 도메인의 권위 TTL이 아니라 애플리케이션이 그 시점에 받은 TTL입니다. EKS Auto Mode 노드의 CoreDNS Corefile은 EKS가 관리하며, 확인 시점의 기본 Corefile에는 `cache 30`이 포함되어 있습니다. 이 값이 캐시 TTL의 상한으로 작용하므로 권위 TTL이 30초를 초과하면 30초로 잘리며, 캐시 히트 시에는 남은 캐시 시간이 TTL로 응답됩니다. 따라서 권위 TTL이 300초인 도메인이라도 엔트리 수명은 1~30초로 가변적입니다.
{: .prompt-warning }

> 이미 established된 연결은 conntrack으로 유지되므로 이 현상의 영향을 받지 않습니다. eBPF 엔트리의 타이머(DNS TTL)와 conntrack 타이머(커널 타임아웃, EKS Auto Mode 기본 300초)는 서로 독립적입니다. NPA 로그의 `Conntrack cleanup Delete` 항목은 차단의 원인이 아니라, 차단 전에 성립했던 옛 연결을 뒤늦게 정리한 기록입니다.
{: .prompt-info }

> 이는 결함이 아니라 의도된 동작입니다. DNS 기반 egress 필터링은 허용된 IP의 유효 기간을 DNS 응답의 TTL에 맞추도록 설계되어 있으며, 이 설계가 목적지의 주소가 변경된 뒤에도 오래된 IP가 계속 허용되는 상황을 방지합니다. 그 대가로 클라이언트가 TTL을 준수하지 않으면 이 글의 증상이 나타납니다.
{: .prompt-warning }

# 해결 방법

## NPA 로그에서 엔트리 만료를 확인

노드의 Network Policy Agent 로그는 도메인이 허용 목록과 대조된 시각과 eBPF 맵에 기록된 엔트리의 수명을 함께 보여 줍니다. 이 두 값으로 차단 시각을 계산할 수 있습니다.

1\. NodeClass에서 `networkPolicyEventLogs`를 활성화하십시오. 자세한 내용은 [Create a Node Class for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/create-node-class.html)를 참조하십시오.

2\. 해당 파드가 실행 중인 노드의 인스턴스 ID를 확인하십시오.

```bash
kubectl get pod <pod-name> -o wide
```

3\. 디버그 컨테이너로 노드에 접근하십시오. EKS Auto Mode는 EC2 관리형 인스턴스를 사용하므로 SSH를 포함하여 인스턴스에 직접 접근할 수 없습니다.

```bash
kubectl debug node/i-0123456789abcdef0 -it --profile=sysadmin \
  --image=public.ecr.aws/amazonlinux/amazonlinux:2023
```

> 노드 로그를 수집하는 권장 방법은 `NodeDiagnostic` 리소스입니다. 이 절차에서는 재현 중인 로그를 실시간으로 확인해야 하므로 디버그 컨테이너를 사용합니다. 두 방법에 대한 자세한 내용은 [Troubleshoot EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-troubleshoot.html)를 참조하십시오.
{: .prompt-info }

4\. 네트워크 정책 로그를 대상 도메인 또는 해석된 IP로 필터링하십시오. 이 로그는 노드의 `/var/log/aws-routed-eni/network-policy-agent.log`에 기록되며, 디버그 컨테이너에서는 경로 앞에 `/host`를 붙여 접근합니다.

```bash
grep -E 'test-domain.example.com|203.0.113.10' \
  /host/var/log/aws-routed-eni/network-policy-agent.log
```

5\. 다음 두 항목을 확인하십시오.

```json
{"level":"debug","caller":"dnsserver/server.go:384",
 "msg":"IPFilter: qname test-domain.example.com. , qtype A, allowed true"}

{"level":"debug","caller":"ipfilter/ipfilter.go:121",
 "msg":"writing IPs [{203.0.113.10 15}] and L4Rules [L4Rule{Protocol:TCP, Port:443, Priority:2100}]"}
```

`allowed true`는 도메인이 허용 목록과 일치했음을 확인해 주므로, 허용 목록 누락을 원인에서 배제할 수 있습니다. `writing IPs` 항목의 IP 뒤에 오는 숫자가 그 엔트리의 수명(초)입니다. 위 예에서는 기록 시각으로부터 15초 후 엔트리가 제거됩니다.

6\. flow log에서 해당 목적지에 대한 DENY 항목의 시각이 위에서 계산한 만료 시각 직후인지 대조하십시오.

## NPA의 판정 방식 검토

하나의 DNS 질의와 하나의 연결이 처리되는 경로는 다음과 같습니다. 맵을 채우는 경로 (1)과 맵을 조회하는 경로 (2)가 분리되어 있습니다.

![npa-fqdn-ttl](/diagrams/posts/npa-fqdn-ttl.ko.svg)

**(1) DNS 질의** — eBPF 맵을 채우는 유일한 경로입니다. 실제 연결은 맵을 갱신하지 않습니다.

* **[1]** 질의된 도메인을 허용 목록과 대조하며, 허용된 질의만 CoreDNS로 전달됩니다.
* **[2]** 캐시 미스일 때만 Route 53 Resolver로 상위 질의가 나갑니다.
* **[3]** 해석된 IP를 기록하며, 엔트리의 수명은 응답 TTL과 같습니다.

**(2) 실제 트래픽** — 판정 기준은 도메인 이름이 아니라 맵에 기록된 IP입니다.

* **[4]** 패킷의 목적지 IP가 맵에 있는지 조회합니다. 없으면 SYN이 폐기되어 연결이 차단됩니다.

정책에 기재한 도메인 목록과 eBPF 맵의 IP 목록은 서로 다른 계층의 제어입니다.

| 제어 항목 | 구성 위치 | 판정 대상 | 차단에 대한 영향 |
|---|---|---|---|
| 도메인 목록 | 정책의 DNS(FQDN) 기반 규칙 | 어떤 도메인의 DNS 질의를 통과시키고 그 결과를 맵에 기록할지 | 어떤 IP가 맵에 들어올 수 있는지를 결정합니다. 그 IP가 언제까지 유효한지는 결정하지 않습니다. |
| eBPF 맵의 IP 엔트리 | NPA가 DNS 응답으로부터 자동 생성 | 실제 패킷의 목적지 IP를 통과시킬지 | 신규 연결의 허용 여부를 결정합니다. 수명은 응답 TTL입니다. |

두 계층이 독립적이므로 도메인 목록을 넓히는 것만으로는 이 문제가 해결되지 않습니다. 도메인이 허용 목록에 있어도 그 도메인의 IP 엔트리가 만료된 상태라면 신규 연결은 차단됩니다.

만료 여부를 결정하는 것은 애플리케이션의 재질의 시점뿐입니다. 이를 확인하려면 정책·파드·목적지를 모두 고정하고 재질의 동작만 바꾸십시오.

| # | 루프 대상 | 재질의 | eBPF 맵 | 결과 |
|---|---|---|---|---|
| 1 | FQDN, 애플리케이션 캐시 없음 | 매 연결 | 갱신됨 | 전 구간 정상 |
| 2 | 해석된 IP 고정 | 없음 | 갱신되지 않음 | 첫 엔트리 만료 이후 전 구간 차단 |
| 3 | FQDN, 애플리케이션 캐시 30초 고정 | 30초 주기 | 지연 갱신 | 간헐적 차단 |

세 경우 모두 동일한 정책과 동일한 도메인을 사용합니다. 재질의 동작만 다르며, 이 동작이 차단 여부를 결정한다는 것이 확인됩니다.

## 애플리케이션 구조에 맞는 대응 선택

영향을 받는 조건은 응답받은 DNS TTL을 따르지 않고 자체 기준으로 IP를 보관하거나 고정하는 경우로 한정됩니다. 애플리케이션을 직접 개발했는지 여부와는 관계가 없습니다.

| 애플리케이션·런타임 구성 | 대응 |
|---|---|
| TTL을 노출하는 API를 사용할 수 있습니다. | FQDN 규칙을 유지하고, 응답의 TTL을 확인하여 그 시점에 다시 해석하도록 구성하십시오. 가장 안정적인 방법입니다. |
| 애플리케이션 측 DNS 캐시를 제거할 수 있습니다. | 캐시를 제거하고 DNS 캐싱을 노드의 CoreDNS에 위임하십시오. 캐시와 엔트리 간의 TTL 불일치 자체가 발생하지 않습니다. |
| 기동 시 1회만 해석하여 IP를 고정합니다. | 연결 시점마다 도메인을 다시 해석하도록 구성하십시오. 런타임이나 프록시에 따라 재해석을 강제하는 별도의 설정이 필요할 수 있으므로 해당 제품의 문서를 확인하십시오. |
| 런타임이 응답 TTL을 무시하고 자체 고정 주기로 캐싱합니다. | FQDN 규칙만으로 안정적인 운영이 어렵습니다. 캐시를 제거할 수 없다면 해당 목적지를 IP(CIDR) 규칙으로 전환하십시오. |
| 애플리케이션이 해석된 IP를 직접 지정하거나 보관합니다. | DNS 질의를 동반하지 않아 맵이 갱신되지 않습니다. IP(CIDR) 규칙으로 전환하십시오. |
| 목적지의 DNS TTL이 짧게 고정되어 있습니다. | 사용자가 조정할 수 없으므로 IP(CIDR) 규칙으로 전환하십시오. Aurora 및 RDS 엔드포인트가 해당됩니다. |

고정 주기로 캐시를 단축하는 방식은 완화 수단일 뿐 완전한 해결책이 아닙니다. CoreDNS가 순간적으로 더 짧은 TTL을 내려주면 고정 주기가 다시 엔트리 수명보다 길어져 간헐적인 차단이 남습니다.

> 런타임이 고정값으로 캐싱하는 것은 결함이 아니라 설계상의 선택입니다. 예를 들어 Bun은 시스템 API(`getaddrinfo`)가 TTL을 노출하지 않기 때문에 응답 TTL과 무관하게 기본 30초로 캐싱하며, `BUN_CONFIG_DNS_TIME_TO_LIVE_SECONDS` 환경 변수로 주기를 조정할 수 있습니다. 다만 이 값도 고정 주기이므로 위와 같은 한계가 그대로 적용됩니다. 자세한 내용은 [Bun DNS](https://bun.sh/docs/api/dns)를 참조하십시오.
{: .prompt-info }

위 표의 마지막 두 항목처럼 애플리케이션이나 목적지 어느 쪽도 조정할 수 없는 경우가 IP(CIDR) 규칙으로 전환할 대표적인 대상입니다. 목적지 측 TTL이 짧게 고정된 예로 Amazon Aurora 및 Amazon RDS 엔드포인트가 있습니다. 이러한 엔드포인트는 빠른 failover를 위해 매우 짧은 TTL을 사용하며, [Best practices with Amazon Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.BestPractices.html)는 클라이언트 DNS 캐시 TTL을 30초 미만으로 유지하도록 권고합니다. 이 값은 사용자가 변경할 수 없으므로 애플리케이션이 그 주기를 따라가도록 구성하는 것은 현실적으로 어렵습니다.

목적지가 VPC 내부 리소스라면 해당 서브넷의 CIDR을 egress 규칙으로 허용하십시오. 다음은 DB 서브넷 대역을 허용하는 예입니다.

```yaml
  egress:
    - action: Accept
      name: allow-db-subnet-cidr
      to:
        - networks: ["10.0.16.0/20"]
      ports:
        - portNumber: { protocol: TCP, port: 5432 }
```

**변경 사항을 검증하십시오.**

1. 애플리케이션이 목적지에 반복 연결하도록 두고, 이전에 차단이 시작되던 시간을 넘겨 관찰하십시오.
2. NPA 로그의 `writing IPs` 항목이 이전 엔트리의 수명 이내에 반복 기록되는지 확인하십시오. 기록 간격이 각 항목의 수명보다 짧아야 합니다.
3. flow log에 해당 목적지에 대한 DENY 항목이 더 이상 나타나지 않는지 확인하십시오.
4. IP(CIDR) 규칙으로 전환한 목적지는 NPA 로그에 DNS 질의 없이도 연결이 유지되는지 확인하십시오.

# FQDN 규칙으로 운영 가능한 범위

DNS 기반 규칙은 클라이언트가 DNS 응답의 TTL을 존중한다는 전제 위에서 동작합니다. 이 전제를 만족하는 목적지에는 FQDN 규칙을, 그렇지 않은 목적지에는 IP(CIDR) 규칙을 사용하여 목적지 특성에 맞게 병행하는 것이 권장되는 구성입니다.

TTL 종속 자체는 EKS에 한정된 특성이 아닙니다. 해석된 IP를 기록하고 그 IP의 유효 기간을 응답 TTL에 맞추는 구조는, 같은 방식으로 DNS 기반 egress 필터링을 제공하는 Cilium 과 Calico 에서도 동일합니다. 차이는 애플리케이션이 TTL을 준수하지 않을 때 이를 완화하는 설정을 제공하는지에 있습니다.

| | 허용 IP의 유효 기간 | 완화 설정 |
|---|---|---|
| EKS Auto Mode (NPA) | DNS 응답 TTL | 제공되지 않습니다. |
| Cilium (`toFQDNs`) | DNS 응답 TTL | `--tofqdns-min-ttl`로 TTL 하한을 지정하고, `--tofqdns-idle-connection-grace-period`로 유휴 연결에 유예 기간을 부여합니다. |
| Calico Enterprise / Cloud | 광고된 TTL | `DNSExtraTTL`로 광고된 TTL에 추가로 유지할 시간을 지정합니다. 이 설정은 OSS Calico에는 없습니다. |

현시점 NPA는 eBPF 엔트리의 유효 기간을 응답 TTL과 별개로 최소 보장하거나 조정하는 옵션을 제공하지 않습니다. 따라서 응답 TTL이 짧게 내려오는 구간에서 애플리케이션의 재질의 주기가 그보다 길면, 그 차이만큼의 차단 구간을 정책 측 설정으로 흡수할 수 없습니다.

CoreDNS의 `cache` 값도 EKS Auto Mode에서는 조정할 수 없습니다. Auto Mode의 CoreDNS는 전통적인 CoreDNS Deployment가 아니라 각 노드의 시스템 서비스로 동작하므로, 애드온의 `configurationValues` 또는 ConfigMap을 통한 조정 경로가 없습니다. 자세한 내용은 [Learn about VPC Networking and Load Balancing in EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-networking.html)의 **CoreDNS considerations**를 참조하십시오. 또한 값을 늘릴 수 있는 환경이라 해도 CoreDNS가 내려주는 TTL은 대상 도메인의 권위 TTL을 상한으로 하므로, 외부 도메인의 TTL에 대한 종속은 해소되지 않습니다.

따라서 애플리케이션의 TTL 준수를 보장할 수 없는 목적지에는 FQDN 규칙만으로 안정적인 운영을 기대하기 어렵습니다. 이러한 목적지는 IP(CIDR) 규칙으로 관리하십시오.

# 그 밖에 고려할 것

* 커넥션 keep-alive 또는 커넥션 풀의 min-idle 설정으로 연결을 상시 유지하는 방법은 보조적으로만 도움이 됩니다. 이미 맺어진 연결에는 유효하지만, 풀 확장·재연결로 새 소켓을 여는 시점에는 동일한 제약이 적용됩니다.
* 정책에서 CoreDNS IP에 대한 53/UDP·TCP egress를 반드시 허용하십시오. 이 규칙이 없으면 DNS 자체가 실패하여 별개의 장애로 나타납니다. CoreDNS IP는 클러스터 서비스 CIDR의 `.10` 주소이며 클러스터 수명 동안 고정됩니다.
* Auto/비-Auto 노드가 혼재된 클러스터에서는 DNS 기반 규칙이 Auto Mode 노드에서만 유효합니다. 워크로드가 어느 노드에 배치되는지 확인하십시오.
* IP(CIDR) 규칙으로 전환할 때는 목적지의 IP 대역이 안정적인지 먼저 확인하십시오. 대역이 변동하는 목적지에는 적합하지 않습니다.
* `networkPolicyEventLogs`를 활성화하면 노드에 flow log가 기록됩니다. 조사가 끝난 뒤에는 로그 볼륨을 고려하여 설정을 검토하십시오.

# 참고 자료

- [Use Network Policies with EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-net-pol.html)
- [Learn about VPC Networking and Load Balancing in EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-networking.html)
- [Troubleshooting Kubernetes network policies for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/network-policies-troubleshooting.html)
- [Create a Node Class for Amazon EKS](https://docs.aws.amazon.com/eks/latest/userguide/create-node-class.html)
- [Troubleshoot EKS Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-troubleshoot.html)
- [Best practices with Amazon Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.BestPractices.html)
