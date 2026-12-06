---
title: '[Kubernetes Deep Dive] Kube-Proxy'
description: Service 와 Pod 의 매핑을 유지하는 kube-proxy 가 어떻게 동작하는지 정리합니다.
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

# 개요

이번에는 우리가 쿠버네티스를 사용하면서 항상 보고 있지만 정확히는 모르겠는 kube-proxy라는 컴포넌트가 무엇인지, 어떻게 동작하는지에 대해서 정리해 보고자 합니다.

# Service

우리는 쿠버네티스에서 Pod란 언제든지 종료될 수 있고 재생성될 수 있기에 일시적인 존재라는 것을 알고 있습니다. 새로운 Pod가 생성되면 이전 Pod의 IP와는 별개의 IP를 할당받게 되며 이로 인해서 우리는 Pod의 IP에 의존할 수 없었습니다.

이러한 문제를 해결하고자 Service가 등장하였습니다. Service는 여러 Pod에게 Stable한 IP와 DNS 이름을 제공하는 역할을 합니다.

> 이 문단 아래는 기존 Chirpy 글에서 쓰던 이미지 참조 문법 그대로입니다.
> `satteri-wiki-image` 플러그인이 `_config.yml` 의 `img_cdn` 과 같은
> `/images` 접두사를 붙여 줍니다.

![kubernetes-node](posts/20240309/kubernetes-node.png)

# 패킷은 어떻게 흐르는가

아래 다이어그램은 draw.io 로 그려 **빌드 타임에 SVG 로 구워집니다**. 클라이언트로 내려가는 JS는 0바이트입니다.

![kube-proxy-flow](/diagrams/posts/kube-proxy-flow.ko.svg)

# iptables 모드와 IPVS 모드

| 항목 | iptables | IPVS |
| --- | --- | --- |
| 룰 조회 복잡도 | O(n) 선형 탐색 | O(1) 해시 |
| 로드밸런싱 알고리즘 | 랜덤 | rr, lc, dh, sh 등 |
| 대규모 Service | 성능 저하 | 안정적 |

인라인 코드는 `kube-proxy --proxy-mode=ipvs` 처럼 표시되고, 코드블록도 정상입니다.

```bash
kubectl -n kube-system get configmap kube-proxy -o yaml | grep mode
```
