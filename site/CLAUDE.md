# blog.cawcaw253.com (site/)

Jekyll + Chirpy 5.3.0 에서 옮겨 온 Astro 7 블로그. 사이트 전체가 이
디렉터리 안에 있다. 레포 루트에는 `images/`(기존 글 이미지), `.claude/`,
배포 워크플로우만 남아 있다.

## 다이어그램 작업

**`drawio-diagram` 스킬을 먼저 읽어라.** 규칙은 전부 거기 있고 실제 출력을
측정해서 정한 것이라 문서 추측으로 대체하면 안 된다. 특히:

- 다이어그램은 `tools/drawio/figures.mjs` 에 코드로 정의하고 빌드 때 SVG 로
  굽는다. `.drawio` XML 을 손으로 쓰지 않는다.
- 마크다운에는 다이어그램 코드블록을 쓸 수 없다. 글 본문 다이어그램도
  `POST_FIGURES` 에 정의해 미리 굽고 이미지로 참조한다.
- draw.io 내장 AWS 스텐실(`mxgraph.aws4`)은 2019 세대라 쓰지 않는다.
  `icon()` 이 `tools/drawio/icons/` 의 최신 아이콘을 `shape=image` 로 박는다.
- 연결점은 `connect()` 가 자동으로 계산한다. 마주보는 변을 고르고 같은 변을
  쓰는 엣지를 n+1 등분한다. `exit`/`entry` 를 수동으로 주지 말 것.
- 교차하는 엣지의 가운데 구간이 겹치면 `channel: <x>` 로 분리한다.
- **다크모드용으로 라이트/다크 두 벌을 굽는다.** `fontColor` 를 하드코딩하면
  `--theme dark` 가 덮지 못해 어두운 글씨가 어두운 배경에 남는다.
- 다이어그램을 고쳤으면 **캡쳐해서 눈으로 확인**

## 환경

```bash
nvm use                       # .nvmrc = 22.23.5. Astro 7 은 >=22.23.4 를 하드
                              # 요구하고 그 아래면 실행을 거부한다 (경고가 아님)
brew install --cask drawio    # 다이어그램 렌더에 필요
npm install
```

npm 설치가 `EACCES` 로 실패하면 사용자 npm 캐시에 root 소유 파일이 섞인
것이다. 임의로 고치지 말고 사용자에게 `sudo chown -R $(whoami) ~/.npm` 를
안내한다.

## 명령

```bash
npm run dev       # diagrams 렌더 + dev 서버 (4321). 검색은 동작하지 않음
                  # 서버는 루프백만 바인딩한다. --host 를 붙이지 말 것
npm run build     # diagrams -> astro build -> pagefind 색인
npm run preview   # 검색까지 확인하려면 이것을 써야 한다
```

`astro dev` / `astro preview` 는 백그라운드 데몬이다
(`npx astro dev status | logs | stop`).

**캐시**: 플러그인이나 prelude 를 고친 뒤에는 `dist` 만 지우면 부족하다.
`rm -rf dist .astro node_modules/.astro public/diagrams src/generated` 까지
해야 이전 렌더가 섞이지 않는다.

## UI 주의사항

**daisyUI 의 `badge-outline` 에 색 모디파이어를 겹치지 말 것.** `.badge` 가
배경을 `--badge-bg` 로, `.badge-outline` 이 글자색을 `--badge-color` 로 묶기
때문에 `hover:badge-neutral` 같은 조합은 **글자색만 바꾸고 배경은 투명하게
남겨** 다크모드에서 읽을 수 없게 된다. Tailwind 유틸리티(`hover:bg-primary`)도
레이어 순서상 `.badge` 를 이기지 못한다.

**이미지는 Tailwind preflight 에서 `display: block` 이다.** 부모의
`text-align: center` 로는 가운데에 오지 않으므로 `margin-inline: auto` 가
필요하다. 테마별로 두 장을 바꿔 끼우는 다이어그램은 양쪽 `display` 를 반드시
같게 둬야 한다 — 한쪽만 `inline` 이면 그 테마만 가운데 정렬된다.

태그는 `global.css` 의 `.tag-chip` 을 쓴다. outline 효과를 직접 구현하고
daisyUI 토큰으로 색을 잡아 두 테마 모두 안전하다. 같은 함정이 있는 컴포넌트를
새로 만들 때도 같은 방식을 쓸 것.

## 구조상 알아야 할 것

**i18n**: `ko` 가 기본이고 접두사가 없다. 기존 Chirpy 퍼머링크
`/posts/:title/` 를 그대로 유지하기 위한 선택이므로 바꾸지 말 것.
`en`/`ja` 는 `/en/`, `/ja/` 접두사. `LOCALE_TAGS` 는 지역 서브태그 없이
`ko`/`en`/`ja` 다 — Pagefind 가 `<html lang>` 을 색인 이름으로 그대로 쓰기
때문이다.

**번역 폴백**: `src/lib/feed.ts` 가 요청 로케일에 번역이 없으면 기본
로케일 원문을 쓰고 `isFallback` 을 세운다. 상세 페이지는 안내 배너를
띄우고 언어 스위처는 해당 언어를 비활성화한다. `hreflang` 도 실제 존재하는
로케일만 선언한다.

**마크다운**: Astro 7 의 기본 프로세서는 `unified` 가 아니라 **Satteri**
(0.11.x, pre-1.0) 다. remark/rehype 플러그인을 쓸 수 없고 `mdastPlugins` /
`hastPlugins` 체계를 쓴다. 서드파티가 얕아서 두 플러그인을 직접 작성했다:

- `satteri-wiki-image.mjs` — 이미지 경로 접두사 + Obsidian 임베드
- `satteri-diagram-theme.mjs` — 다이어그램 이미지를 라이트/다크 두 장으로
- `satteri-kramdown-ial.mjs` — Chirpy 의 `{: ... }` 해석

마크다운 코드블록으로 다이어그램을 그릴 수는 없다. draw.io 로 미리 구운
SVG 를 글에서 이미지로 참조한다 (`/diagrams/posts/<name>.<locale>.svg`).

**Chirpy 문법**: 옮겨 온 글 13편에는 kramdown IAL 이 남아 있고
`satteri-kramdown-ial.mjs` 가 렌더 타임에 처리한다. 원문을 고치지 않는
쪽을 택했다(Obsidian 원문과 어긋나지 않게). 고칠 때 걸린 함정 셋:

- `{: .prompt-* }` 줄은 `>` 가 없어도 blockquote 안 문단의 **lazy
  continuation** 이라 text 노드 끝에 붙어 들어온다.
- Astro 는 `smartypants` 를 기본으로 켜므로 IAL 안의 `"` 가 이미 `“ ”` 다.
  곧은 따옴표만 받는 정규식을 쓰면 **style 이 조용히 사라진다**.
- `data.hProperties.style` 은 Satteri 가 JSX 스타일 객체로 바르게 바꾸지만
  **Astro 가 그 prop 을 버린다**. class 는 남고 style 만 사라진다. 그래서
  style 이 걸린 이미지는 raw `<img>` HTML 로 교체한다.

**이미지 경로**: 기존 블로그는 `img_path` 가 아니라 **`img_cdn`** 을 쓴다
(`.../images/`). 따라서 접두사는 `/images` 이고 실제 파일은 레포 루트
`images/posts/...` 다. `public/images` 는 그쪽으로 걸어 둔 심링크다.

**검색**: `data-pagefind-body` 가 붙은 상세 페이지만 색인한다. 목록
페이지는 `BaseLayout` 의 `noIndex` prop 으로 제외한다 — 전 페이지에 반복되는
네비게이션이 결과를 오염시키는 것을 막기 위함이다.

## 태그·카테고리 어휘

**새 값을 즉흥적으로 만들지 말 것.** 태그는 `/tags/<값>/` 페이지를 만들므로
같은 뜻의 값이 둘 있으면 페이지도 둘로 갈린다. 한 번 그렇게 번졌다 —
`iac` 와 `infrastructure as code`, `csi` 와 `csi-driver`, 카테고리는 `Git` 과
`git` 이 대소문자만 다른 별개 값이었다. 글 13편에 태그 23개가 있었고 그중
11개는 한 편에만 달려 사실상 막다른 페이지였다.

태그는 **소문자 kebab-case**, 공백 금지(URL 에 `%20` 이 들어간다).
카테고리는 **대문자로 시작**하고 글당 최대 2개.

```
태그   aws container csi-driver deep-dive basic devops dns git iac
       infrastructure kubernetes network storage
       (외부 글 전용) eks agent ai codedeploy
카테고리 AWS Container DevOps Git IaC Infrastructure Kubernetes Network Storage
```

`basic` / `deep-dive` 는 난이도 축이라 둘 중 하나만 붙인다 (`advanced` 는
`deep-dive` 로 합쳤다). 주제 하나를 가리키는 단발 라벨(`lease`, `heartbeat`,
`volume`, `service`, `coredns`, `node`, `docker`)은 쓰지 않는다 — 글 제목이
이미 그 역할을 한다. 목록에 없는 값이 정말 필요하면 **최소 두 편에 달 수
있을 때** 추가한다.

## 레포 주의사항

이 레포는 GitHub Pages 공개 레포다. 루트 `/temp` 는 .gitignore 에 넣어
두었다 (AWS 고객 케이스 메모를 거기 두던 자리다). 커밋 전에
`git diff --cached --name-only` 로 staged 목록을 눈으로 확인한다.

커밋 메시지는 `.commitlintrc.json` 의 conventional 규칙을 따른다. 단,
**이 머신에서는 그 규칙을 검사하는 훅이 돌지 않는다** — `/etc/gitconfig` 의
`core.hooksPath` 가 git-defender 를 가리켜서 `.husky/commit-msg` 가 실행되지
않고, commitlint 도 설치돼 있지 않다. 형식은 직접 맞춰야 한다.
`core.hooksPath` 는 보안 도구가 쓰는 설정이므로 건드리지 말 것.
