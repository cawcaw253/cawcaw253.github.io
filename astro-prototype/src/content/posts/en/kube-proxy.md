---
title: '[Kubernetes Deep Dive] Kube-Proxy'
description: How kube-proxy keeps the mapping between a Service and its Pods.
date: 2024-03-09 21:55:00 +0900
categories:
  - Kubernetes
  - Network
tags:
  - kubernetes
  - network
  - deep-dive
  - service
---

# Overview

kube-proxy is a component we stare at constantly while running Kubernetes without ever quite knowing what it does. Let's fix that.

# Service

Pods are ephemeral: they can be terminated and recreated at any time, and a new Pod gets a different IP. So you cannot depend on a Pod's IP.

Services exist to solve this. A Service gives a set of Pods a stable IP and DNS name.

# How the packet flows

The diagram below is drawn in draw.io and **baked into SVG at build time** — zero client-side JavaScript.

![kube-proxy-flow](/diagrams/posts/kube-proxy-flow.en.svg)

# iptables mode vs IPVS mode

| Aspect | iptables | IPVS |
| --- | --- | --- |
| Rule lookup | O(n) linear scan | O(1) hash |
| LB algorithms | random only | rr, lc, dh, sh, … |
| At scale | degrades | stays flat |

```bash
kubectl -n kube-system get configmap kube-proxy -o yaml | grep mode
```
