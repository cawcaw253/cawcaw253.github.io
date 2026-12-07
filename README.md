# blog.cawcaw253.com

[blog.cawcaw253.com](https://blog.cawcaw253.com) 의 소스. Astro 7 + daisyUI 5,
한국어 기본에 en/ja 를 더한 다국어 구성이고 아키텍처 다이어그램은 draw.io 로
빌드 때 SVG 로 굽는다.

2024 년까지는 Jekyll + Chirpy 5.3.0 이었다. 글 URL(`/posts/<slug>/`)은
그때 그대로 유지한다.

## 구조

```
astro-prototype/      사이트 전체 (글, 다이어그램, 템플릿, 렌더러)
images/               기존 글의 이미지. astro-prototype/public/images 가 심링크로 가리킨다
.claude/skills/       프로젝트 스킬 (commit, drawio-diagram)
.github/workflows/    release 브랜치 push -> GitHub Pages 배포
```

디렉터리 이름이 아직 `astro-prototype` 인데 더는 프로토타입이 아니다.
바꾸려면 워크플로우의 경로도 같이 고쳐야 한다.

## 새 PC 에서 시작하기

```bash
git clone <this repo> && cd cawcaw253.github.io/astro-prototype

nvm install && nvm use        # .nvmrc = 22.23.5
                              # Astro 7 은 node >= 22.23.4 를 하드 요구한다
                              # (경고가 아니라 실행 거부)

brew install --cask drawio    # 다이어그램 렌더에 필요. 없으면 빌드가 멈춘다

npm ci
npm run dev                   # http://localhost:4321
```

`npm install` 이 `EACCES` 로 실패하면 npm 캐시에 root 소유 파일이 섞인
것이다. `sudo chown -R $(whoami) ~/.npm` 으로 고친다.

자세한 내용은 [`astro-prototype/README.md`](astro-prototype/README.md) 에 있다.

## 브랜치

| 브랜치 | 용도 |
| --- | --- |
| `master` | 기본 브랜치 |
| `release` | 배포 브랜치. push 하면 워크플로우가 GitHub Pages 로 올린다 |

작업은 피처 브랜치에서 하고 `release` 에는 직접 커밋하지 않는다.

## 커밋

`.commitlintrc.json` 의 Conventional Commits 규칙을 따르고 메시지는 영어로
쓴다. 상세 규칙은 `.claude/skills/commit/SKILL.md` 에 있다.

이 규칙을 검사하는 git 훅은 지금 돌지 않는다 — 자세한 사정은 스킬 문서에
적어 두었다.
