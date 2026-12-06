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

이 문서는 `tools/drawio/figures.mjs` 의 `DOCS['vpc-3tier'].localized = false` 라서
**언어 중립 SVG 1장을 세 로케일이 공유**합니다. AWS 리소스 이름은 어차피 영문이라
대부분의 아키텍처가 이 경우에 해당합니다.