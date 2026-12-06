---
title: '[Kubernetes Deep Dive] CoreDNS'
description: 클러스터 내부 DNS 질의가 CoreDNS 로 흘러가는 경로를 정리합니다.
date: 2024-04-28 17:32:00 +0900
categories:
  - Kubernetes
tags:
  - kubernetes
  - coredns
---

# 개요

Kubernetes에서는 클러스터 내부의 Pod에서 도메인을 찾고자 할 때 외부 DNS 서버가 아닌 내부 DNS인 CoreDNS에 질의를 하게 됩니다.

> 기존에는 Kube-DNS가 이 역할을 했었습니다. 그러나 `1.12` 버전부터 CoreDNS가 표준으로 채택되었습니다.

# CoreDNS 기본 구성

우선 CoreDNS는 Pod로 실행되기에 Service를 통해 요청을 받게 됩니다.

![coredns-query](/diagrams/posts/coredns-query.ko.svg)

이 다이어그램은 `tools/drawio/figures.mjs` 에 코드로 정의되어 있어서 git diff 로 변경 이력을 추적할 수 있고, 라벨만 바꿔 ko/en/ja 세 장을 같은 정의에서 생성합니다.
