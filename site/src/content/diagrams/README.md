# diagrams/

갤러리 다이어그램 문서. 지금은 비어 있다.

프로토타입 때 넣어 둔 가상의 아키텍처 세 개(eks-multi-az, vpc-3tier,
llm-gateway)를 지웠다. 실제로 그린 것이 아니라 구조 검증용이었다.

이 디렉터리 자체는 남겨 둔다 — 지우면 Astro 의 glob 로더가 base 디렉터리가
없다고 경고한다.

## 추가하는 방법

1. `tools/drawio/figures.mjs` 에 figure 함수를 쓰고 `DOCS` 에 등록한다.
   라벨은 `L('key')` 로 두고 `tools/drawio/labels.json` 에 로케일별로 적는다.
2. 여기에 `<slug>/index.md` 를 만든다. `figures[].file` 은 1 에서 등록한
   장 이름과 정확히 같아야 한다.
3. `npm run dev` 로 렌더하고 **눈으로 확인한다.**

```markdown
---
title:
  ko: 제목
  en: Title
description:
  ko: 한 줄 설명
date: 2026-12-07
tags: [eks, networking]
figures:
  - file: 01-overview        # figures.mjs 의 DOCS[slug].figures 이름
    caption:
      ko: 정상 상태
    note:
      ko: 캡션보다 긴 설명. 생략 가능.
---

본문. 다이어그램 위에 붙는 도입 글이다.
```

작도 규칙은 `drawio-diagram` 스킬에 있다. `README.md` 는 글이 아니므로
컬렉션 스키마(`*/index.md` 패턴)에 걸리지 않는다.
