---
title:
  ko: LLM 게이트웨이 멀티 프로바이더 (아이콘 예시)
  en: LLM Gateway Multi-Provider (icon demo)
  ja: LLM ゲートウェイ マルチプロバイダ（アイコン例）
description:
  ko: AWS·Azure·Anthropic·OpenAI 아이콘을 넣어 본 예시입니다. 아이콘이 레이아웃·글자 크기에 어떻게 영향을 주는지 확인하려고 만들었습니다.
  en: A sample using AWS, Azure, Anthropic, and OpenAI icons, to see how icons affect layout and label sizing.
  ja: AWS・Azure・Anthropic・OpenAI のアイコンを入れた例です。アイコンがレイアウトと文字サイズにどう影響するかを確認するために作成しました。
date: 2026-12-06
tags:
  - llm
  - gateway
  - multicloud
  - icons
figures:
  - file: 01-providers
    caption:
      ko: 멀티 프로바이더 라우팅
      en: Multi-provider routing
      ja: マルチプロバイダルーティング
    note:
      ko: 아이콘 노드(shape:image)는 라벨이 도형 밖에 붙으므로, 라벨이 길어도 아이콘이 늘어나지 않습니다. person·cloud 같은 내장 도형이 라벨 폭에 맞춰 퍼지는 것과 다른 점입니다.
      en: Icon nodes (shape:image) place the label outside the shape, so a long label never stretches the icon. Built-in shapes like person or cloud do stretch to fit their label.
      ja: アイコンノード（shape:image）はラベルが図形の外に付くため、ラベルが長くてもアイコンは伸びません。person や cloud などの組み込み図形がラベル幅に合わせて広がるのとは異なります。
  - file: 02-fallback
    caption:
      ko: 폴백 경로
      en: Fallback path
      ja: フォールバック経路
---

## 이 문서의 목적

아이콘을 쓰면 다이어그램이 어떻게 보이는지 확인하려고 만든 예시입니다.
구조는 `tools/drawio/figures.mjs` 에 코드로 정의되어 있습니다.

```js
icon({ id: 'bedrock', label: 'Amazon Bedrock', resIcon: ICON.bedrock, x: 168, y: 38, parent: 'prov' })
```

## 아이콘은 로컬 파일만 씁니다

draw.io 에 내장된 AWS 스텐실은 `mxgraph.aws4`(2019 세대)까지라 평면 배경 +
검은 선입니다. 그래서 내장 스텐실을 쓰지 않고, 최신 세대 아이콘을
`tools/drawio/icons/` 에 두고 `shape=image` + data URI 로 박습니다.

`--embed-svg-images` 와 함께 결과 SVG 한 장이 자체 완결되므로 독자 브라우저가
런타임에 외부 요청을 보내지 않습니다.

## 그라데이션과 선화가 섞인 이유

AWS 아이콘 체계 자체가 그렇습니다.

| 분류 | 모양 | 예 |
| --- | --- | --- |
| 서비스 | 컬러 그라데이션 타일 | ELB, EKS, EC2, Aurora, S3, Bedrock |
| 리소스 | 보라색 선화 | NAT Gateway, Internet Gateway |
| 일반 | 검은 선화 | User |

Anthropic 과 OpenAI 는 공식 아이콘 출처가 없어 브랜드 색 타일로 두었습니다.
`tools/drawio/icons/README.md` 에 파일별 출처와 교체 방법이 있습니다.
