---
title:
  ko: VPC 3-Tier 기본 구성
  en: VPC 3-Tier Baseline
  ja: VPC 3層 基本構成
description:
  ko: public / private / isolated 서브넷으로 나눈 기본 VPC 토폴로지와 트래픽 경로입니다.
  en: A baseline VPC split into public, private, and isolated subnets, with its traffic paths.
  ja: public / private / isolated サブネットに分けた基本的な VPC トポロジとトラフィック経路です。
date: 2026-10-02
tags:
  - vpc
  - networking
  - ecs
figures:
  - file: 01-topology
    caption:
      ko: 서브넷 토폴로지
      en: Subnet topology
      ja: サブネットトポロジ
    note:
      ko: 데이터베이스는 isolated 서브넷에 두어 인터넷 경로를 아예 갖지 않게 합니다.
      en: The database lives in an isolated subnet so it has no internet path at all.
      ja: データベースは isolated サブネットに置き、インターネット経路を一切持たせません。
  - file: 02-traffic-flow
    caption:
      ko: 인바운드 / 아웃바운드 경로
      en: Inbound / outbound paths
      ja: インバウンド / アウトバウンド経路
---

서브넷을 셋으로 나누는 기준은 **인터넷 경로를 어디까지 허용하는가**입니다.

- **public** — 인바운드와 아웃바운드 모두 허용. Internet Gateway 로 직접 나간다. ALB 처럼 외부에서 들어와야 하는 것만 둔다.
- **private** — 아웃바운드만 허용. NAT Gateway 를 거쳐 나가고 외부에서 직접 들어올 수 없다. 애플리케이션이 여기 있다.
- **isolated** — 양쪽 다 없음. 라우팅 테이블에 `0.0.0.0/0` 항목 자체를 두지 않는다. 데이터베이스가 여기 있다.

세 번째가 핵심입니다. 보안 그룹만으로 데이터베이스를 막으면 규칙 하나가 잘못 열렸을 때 바로 인터넷에 노출되지만, 라우팅에 경로가 없으면 보안 그룹이 틀려도 나갈 길이 없습니다.