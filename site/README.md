# blog.cawcaw253.com

Jekyll + Chirpy 5.3.0 에서 옮겨 온 Astro 7 블로그. 글 13편과 다이어그램
문서가 모두 여기에 있다. 레포 루트에 남은 것은 `images/`(기존 글 이미지),
`.claude/`(스킬), 배포 워크플로우뿐이다.

## 사전 준비

```bash
# 1) Node 22.23.4 이상 (Astro 7 이 하드 요구. 그 아래는 실행 거부됨)
nvm install && nvm use          # .nvmrc = 22.23.5

# 2) draw.io 데스크톱 (다이어그램 렌더)
brew install --cask drawio
```

## 실행

```bash
npm install
npm run dev        # diagrams 렌더 후 dev 서버 (localhost:4321)
```

검색은 Pagefind 색인이 필요해서 **dev 서버에서는 동작하지 않는다**
(안내 문구가 대신 뜬다). 검색까지 확인하려면:

```bash
npm run build      # diagrams -> astro build -> pagefind 색인
npm run preview    # localhost:4321
```

`astro dev` / `astro preview` 는 백그라운드 데몬으로 뜬다.

```bash
npx astro dev status / logs / stop
npx astro preview status / logs / stop
```

## 둘러볼 경로

| URL | 확인할 것 |
| --- | --- |
| `/` | 글 + 외부 링크 + 다이어그램이 한 피드에 섞인 타임라인 |
| `/posts/kube-proxy/` | 본문 다이어그램, 이미지 경로 재작성, 기존 Chirpy URL 보존 |
| `/posts/kubernetes-basic/` | Chirpy IAL (`{: style=... .left}`) 로 나란히 놓은 이미지 두 장 |
| `/posts/pets-vs-cattle/` | Chirpy 프롬프트 블록 (`{: .prompt-info }`) |
| `/en/posts/kube-proxy/` | 번역 없음 -> 원문 + 폴백 배너, 스위처에서 en 비활성 |
| `/diagrams/` | 갤러리 (썸네일 + 타이틀 + 날짜 + 장수) |
| `/diagrams/eks-multi-az/` | 다이어그램 상세. 2장 + 캡션/설명 + 원본 열기 |
| `/en/diagrams/eks-multi-az/` | 같은 다이어그램의 영문 라벨 버전 |
| `/tags/` | 태그 클라우드 (빈도순, 크기로 밀도 표현) |
| `/tags/eks/` | 해당 태그의 글·외부 링크·다이어그램 모음 |
| `/search/` | Pagefind 검색 (프로덕션 빌드 필요) |

## 구조

```
src/
├─ content.config.ts         컬렉션 스키마 (posts / externals / diagrams)
├─ content/
│  ├─ posts/{ko,en,ja}/      로컬 글. 같은 slug = 번역본
│  ├─ externals.yml          외부에 쓴 글. 상세 페이지 없이 피드에만 노출
│  └─ diagrams/<slug>/       다이어그램 문서 (여러 장)
├─ i18n/ui.ts                UI 문구 + 로케일 유틸
├─ lib/
│  ├─ feed.ts                posts + externals + diagrams 병합, 태그 집계
│  └─ paths.ts               [...lang] 정적 경로 생성
├─ plugins/
│  ├─ satteri-diagram-theme.mjs  다이어그램 이미지를 라이트/다크 두 장으로
│  ├─ satteri-kramdown-ial.mjs   Chirpy `{: ... }` 해석
│  └─ satteri-wiki-image.mjs     Chirpy img_cdn 대체 + Obsidian 임베드
├─ pages/[...lang]/          ko 는 접두사 없음, en/ja 는 /en /ja
└─ (렌더러는 tools/drawio/ 에 있다)
```

## 다이어그램 추가하기

모든 다이어그램은 **draw.io** 다. `.drawio` XML 을 손으로 쓰지 않고
`tools/drawio/figures.mjs` 에 코드로 정의한다.

```
tools/drawio/
  figures.mjs   다이어그램 정의 + DOCS(갤러리) + POST_FIGURES(글 본문)
  build.mjs     XML 헬퍼: icon() group() tile() edge() mxfile(), ICON 맵
  labels.json   ko / en / ja 라벨
  icons/        아이콘 PNG (data URI 로 임베드)
  render.mjs    생성 -> 치환 -> drawio CLI -> 매니페스트
```

### 갤러리 다이어그램

1. `figures.mjs` 에 빌더 함수를 쓰고 `DOCS` 에 등록한다.

```js
export const DOCS = {
  'my-arch': {
    localized: true,          // false = 언어 중립 SVG 1장을 세 로케일이 공유
    figures: [['01-overview', myOverview]],
  },
};
```

2. 새 라벨 키는 `labels.json` 의 세 로케일에 모두 추가한다. 빌더에서는
   `L('key')` 로 참조하면 `${key}` 자리표시자가 들어간다.
3. `src/content/diagrams/my-arch/index.md` 를 만든다. `figures[].file` 은
   `DOCS` 에 등록한 장 이름과 일치해야 한다.

### 글 본문 다이어그램

draw.io 는 마크다운 코드블록 안에서 렌더할 수 없다. 미리 굽고 이미지로
참조한다.

1. `POST_FIGURES` 에 등록한다 (항상 로케일별).
2. 글에서 **절대 경로**로 참조한다.

```markdown
![kube-proxy-flow](/diagrams/posts/kube-proxy-flow.ko.svg)
```

로케일별 마크다운이 각자 자기 SVG 를 가리킨다. 상대 경로를 쓰면
`satteri-wiki-image.mjs` 가 기존 Chirpy 이미지로 보고 `/images` 접두사를
붙여 버린다.

### 아이콘

**draw.io 내장 AWS 스텐실을 쓰지 않는다.** `mxgraph.aws4` 는 2019 세대라
평면 배경 + 검은 선이다. draw.io 32.8.0 에는 `aws`/`aws2`/`aws3`/`aws4` 만
있고 `aws24`/`aws25` 는 없다.

`icon()` 이 `tools/drawio/icons/` 의 최신 세대 아이콘을 `shape=image` +
base64 data URI 로 박는다. `--embed-svg-images` 와 함께 자체 완결 SVG 가
되어 런타임 외부 요청이 없다.

그라데이션 타일과 선화가 섞이는 것은 **AWS 아이콘 체계 자체가 그렇기
때문이며 정상이다.**

| 분류 | 모양 | 예 |
| --- | --- | --- |
| 서비스 | 컬러 그라데이션 타일 | ELB, EKS, EC2, Fargate, Aurora, S3, ECR, Bedrock |
| 리소스 | 보라색 선화 | NAT Gateway, Internet Gateway, ENI |
| 일반 | 검은 선화 | User |

NAT Gateway / Internet Gateway 의 그라데이션 버전은 존재하지 않는다. 대신
서비스 타일이 있는 것은 그쪽을 써야 한다 — ALB 는 선화인
`elb-application-load-balancer.png` 가 아니라 `elastic-load-balancing.png` 다.

출처와 교체 방법은 `tools/drawio/icons/README.md` 에 있다.

### 선 겹침과 교차 (draw.io 를 쓰는 주된 이유)

| 문제 | 해결 |
| --- | --- |
| X자 교차 | `edgeStyle=orthogonalEdgeStyle` (`edge()` 기본값) |
| 두 선이 같은 경로를 타서 한 줄처럼 보임 | 고정 연결점 `exit: [x,y]`, `entry: [x,y]` (0~1 비율) |
| 랭크를 바꿔 타는 선들이 한 수직 채널에 뭉침 | `points: [[x,y], ...]` 경유점으로 채널 분리 |
| 교차가 꼭 남아야 할 때 | `jumpStyle=arc` (`edge()` 기본값) |

직교 라우팅만으로는 같은 경로를 타는 평행선이 분리되지 않는다. 실측: 소스
2개에서 타깃 2개로 가는 네 선이 `exit`/`entry` 를 주기 전까지 두 줄로 보였다.

**경유점은 다이어그램 절대 좌표다.** 엣지 양 끝이 컨테이너 안에 있어도
상대 좌표가 아니다. 컨테이너 `x` + 자식 `x` 로 절대 위치를 계산하고, 채널이
해당 컨테이너 안에 머물게 해야 한다 — VPC 밖으로 나간 경유점은 선을 VPC
밖으로 빼서 의미를 틀어 버린다.

### 그 외 주의사항 (실측)

- `icon()` 은 라벨을 아이콘 **아래**에 둔다. draw.io 는 자식의 바깥 라벨
  때문에 부모 컨테이너를 넓혀 주지 않으므로, 그룹 높이를 라벨까지 고려해
  잡아야 한다. 440px 그룹을 470px 로 올려야 "OpenAI API" 가 들어갔다.
- `tile()` 의 `verticalLabelPosition` 은 `middle` 이어야 한다. `bottom` 이면
  타일 안 글자가 밖으로 빠져 아래 라벨과 포개진다.
- 클러스터 상하는 **선언 순서**를 따른다. `AZ A` 를 먼저 선언하면 A 가 위다.
- drawio CLI 는 기동이 느리다. `render.mjs` 는 치환된 파일을 한 디렉터리에
  모아 `--export --recursive` **한 번**으로 변환한다. 장마다 호출하면 기동
  비용이 20배가 된다.

## 표시 크기 정책

| 위치 | 제한 |
| --- | --- |
| 갤러리 썸네일 | 고정 `h-40` (160px), `object-contain` |
| 상세 페이지 figure | `max-h-min(70vh, 560px)` |
| 글 본문 다이어그램 | `max-h-min(70vh, 520px)`, 폭은 본문 768px -> 최대 1280px 블리드 |

세로로 긴 다이어그램이 화면을 다 먹지 않도록 높이를 제한한다. 원본 크기는 각 figure 캡션의 "원본 크기로 열기" 로 본다.

## 기존 글의 이미지 경로

기존 Chirpy 설정은 `img_path` 가 아니라 **`img_cdn`** 을 쓴다.

```yaml
# 원본 _config.yml
img_cdn: 'https://blog.cawcaw253.com/images/'
```

즉 `![alt](posts/20240309/x.png)` 의 접두사는 `/images` 이고 실제 파일은
레포 루트의 `images/posts/...` 에 있다. `satteri-wiki-image.mjs` 가 이
접두사를 붙인다.

`public/images` 는 레포 루트 `images/` 로 걸어 둔 심링크다. Astro 가 빌드
때 실제 파일을 `dist/` 로 복사한다(확인됨).

## Chirpy 문법

옮겨 온 글에는 kramdown IAL 이 남아 있다. 본문을 고치지 않고
`satteri-kramdown-ial.mjs` 가 렌더 타임에 해석한다.

| 원문 | 결과 |
| --- | --- |
| `> 문장` + `{: .prompt-tip }` | `blockquote.prompt.prompt-tip` (색은 `global.css`) |
| `![a](x.png){: style="max-width: 48%" .left}` | style/class 가 붙은 `<img>` |

주의한 두 가지:

- `{: .prompt-* }` 줄은 `>` 가 없어도 **blockquote 안 문단의 lazy
  continuation** 이라 text 노드 끝에 붙어서 들어온다.
- Astro 는 `smartypants` 를 기본으로 켜므로 IAL 의 `"` 가 이미 `“ ”` 로
  바뀌어 있다. 곧은 따옴표만 받으면 style 이 **조용히 사라진다**.
- `data.hProperties.style` 로 넘기면 Satteri 는 JSX 스타일 객체로 정확히
  변환하지만 Astro 가 그 prop 을 렌더하지 않는다. 그래서 style 이 걸린
  이미지는 raw `<img>` HTML 로 바꿔 끼운다.

## 검색 (Pagefind)

- `data-pagefind-body` 가 붙은 글/다이어그램 상세만 색인한다.
- 헤더·푸터와 목록 페이지(`noIndex`)는 `data-pagefind-ignore` 로 제외한다.
  전 페이지에 반복되는 문구가 결과를 오염시키는 것을 막는다.
- `<html lang>` 을 보고 로케일별 색인(ko-kr / en / ja-jp)을 자동 선택한다.

## 배포

`release` 브랜치에 push 하면 `.github/workflows/pages-deploy.yml` 이
GitHub Pages 로 올린다. 러너에 draw.io 데스크톱(.deb)과 xvfb 를 깔고
`xvfb-run npm run build` 를 돌린다 — 생성된 SVG 는 커밋하지 않기 때문이다
(아이콘을 data URI 로 박아 장당 ~200KB, 40장이면 5.7MB 이고 다이어그램을
고칠 때마다 전부 다시 쓰인다).

**이 워크플로우는 아직 CI 에서 실행해 본 적이 없다.** 처음에는
`workflow_dispatch` 로 수동 실행해서 draw.io 단계를 확인할 것.

## 피드 / 색인

| 경로 | 내용 |
| --- | --- |
| `/feed.xml` | RSS 2.0. Chirpy 가 쓰던 주소를 그대로 유지한다 (그쪽은 Atom 이었다) |
| `/en/feed.xml`, `/ja/feed.xml` | 로케일별 피드 |
| `/sitemap-index.xml` | `@astrojs/sitemap` 이 생성. 각 URL 에 로케일 대안을 달아 준다 |
| `/robots.txt` | `public/` 의 정적 파일. 사이트맵 인덱스를 가리킨다 |

피드 항목은 글 + 외부 링크 + 다이어그램이다 (첫 화면 타임라인과 동일).
`@astrojs/rss` 의 항목 타입에는 `guid` 가 없고 `link` 에서 자동으로 만든다.

## 아직 안 넣은 것

- Giscus 댓글
- 아카이브(연도별) 페이지
- en/ja 번역 (기계 구조는 다 있고 번역문만 없다. 지금은 전부 ko 폴백)
