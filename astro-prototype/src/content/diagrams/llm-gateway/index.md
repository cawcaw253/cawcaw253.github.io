---
title:
  ko: LLM 게이트웨이 멀티 프로바이더 라우팅
  en: LLM Gateway Multi-Provider Routing
  ja: LLM ゲートウェイ マルチプロバイダルーティング
description:
  ko: 하나의 OpenAI 호환 엔드포인트 뒤에 Bedrock·Azure OpenAI·Anthropic·OpenAI 를 두고 라우팅과 폴백을 처리하는 구성입니다.
  en: One OpenAI-compatible endpoint fronting Bedrock, Azure OpenAI, Anthropic, and OpenAI, with routing and fallback behind it.
  ja: 1 つの OpenAI 互換エンドポイントの背後に Bedrock・Azure OpenAI・Anthropic・OpenAI を置き、ルーティングとフォールバックを処理する構成です。
date: 2026-12-06
tags:
  - llm
  - gateway
  - multicloud
figures:
  - file: 01-providers
    caption:
      ko: 멀티 프로바이더 라우팅
      en: Multi-provider routing
      ja: マルチプロバイダルーティング
    note:
      ko: 애플리케이션은 게이트웨이의 OpenAI 호환 엔드포인트 하나만 안다. 모델 이름으로 프로바이더가 갈리므로 프로바이더를 바꿀 때 애플리케이션 코드가 바뀌지 않는다.
      en: The application only knows the gateway's OpenAI-compatible endpoint. The model name selects the provider, so swapping providers needs no application change.
      ja: アプリケーションはゲートウェイの OpenAI 互換エンドポイントだけを知っています。モデル名でプロバイダが決まるため、プロバイダを変えてもアプリケーションコードは変わりません。
  - file: 02-fallback
    caption:
      ko: 폴백 경로
      en: Fallback path
      ja: フォールバック経路
    note:
      ko: 1차 프로바이더가 레이트 리밋이나 5xx 를 반환하면 2차로 넘긴다. 프로바이더마다 토크나이저와 가격이 다르므로 폴백은 품질과 비용이 바뀌는 선택이고, 어느 경로로 응답했는지 트레이스에 남겨야 한다.
      en: When the primary returns a rate limit or a 5xx, the request moves to the secondary. Providers differ in tokenizer and price, so a fallback changes both quality and cost — record which path answered in the trace.
      ja: 一次プロバイダがレートリミットや 5xx を返した場合、二次へ切り替えます。プロバイダごとにトークナイザと価格が異なるため、フォールバックは品質とコストが変わる選択です。どの経路が応答したかをトレースに残す必要があります。
---

프로바이더를 여러 개 쓰는 이유는 대개 가용성이 아니라 **모델 선택권**입니다. 작업마다 잘 맞는 모델이 다르고, 같은 모델이라도 리전·쿼터·단가가 프로바이더별로 다릅니다.

이때 애플리케이션이 프로바이더 SDK 를 직접 호출하면 모델을 바꿀 때마다 코드가 바뀝니다. 게이트웨이를 하나 두고 OpenAI 호환 스펙으로 고정하면, 바뀌는 것은 요청의 `model` 필드와 게이트웨이 설정뿐입니다.

아래 두 장은 평시 라우팅과 1차 프로바이더가 실패했을 때의 경로입니다.
