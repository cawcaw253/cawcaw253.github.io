---
title:
  ko: EKS 멀티 AZ 데이터 플레인
  en: EKS Multi-AZ Data Plane
  ja: EKS マルチ AZ データプレーン
description:
  ko: 두 가용영역에 노드그룹을 나눠 배치했을 때 정상 상태와 AZ 장애 상태의 트래픽 경로입니다.
  en: Traffic paths in steady state and during an AZ outage, with node groups split across two zones.
  ja: 2 つのアベイラビリティゾーンにノードグループを分散した場合の、定常時と AZ 障害時のトラフィック経路です。
date: 2026-11-20
tags:
  - eks
  - networking
  - multi-az
figures:
  - file: 01-overview
    caption:
      ko: 정상 상태 구성
      en: Steady state
      ja: 定常時の構成
    note:
      ko: ALB 가 두 AZ 의 노드그룹으로 트래픽을 균등 분산합니다. 컨트롤 플레인은 AWS 관리 영역에 있습니다.
      en: The ALB spreads traffic evenly across node groups in both AZs. The control plane sits in the AWS-managed account.
      ja: ALB は両 AZ のノードグループへトラフィックを均等に分散します。コントロールプレーンは AWS 管理領域にあります。
  - file: 02-failover
    caption:
      ko: AZ A 장애 시
      en: AZ A outage
      ja: AZ A 障害時
    note:
      ko: 헬스체크가 실패하면 ALB 가 해당 타깃을 제외하고 남은 AZ 로 전체 트래픽을 보냅니다. 그래서 각 AZ 는 피크 트래픽을 단독으로 받을 여유가 있어야 합니다.
      en: Once health checks fail the ALB drains those targets and sends all traffic to the surviving AZ. Each AZ therefore needs headroom to absorb peak traffic alone.
      ja: ヘルスチェックが失敗すると ALB は対象を除外し、残る AZ に全トラフィックを送ります。そのため各 AZ は単独でピークを受けられる余力が必要です。
---

멀티 AZ 구성에서 가장 자주 놓치는 부분은 **용량 계획**입니다. AZ 두 개로 나눠 두면 가용성은 올라가지만, 한쪽이 죽었을 때 남은 쪽이 전체 트래픽을 받아야 하므로 각 AZ 는 평시 사용률이 50% 를 넘지 않아야 합니다.

아래 두 장은 같은 구성의 정상 상태와 장애 상태입니다.
