// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import { satteriDiagramTheme } from './src/plugins/satteri-diagram-theme.mjs';
import { satteriKramdownIal } from './src/plugins/satteri-kramdown-ial.mjs';
import { satteriWikiImage } from './src/plugins/satteri-wiki-image.mjs';

export default defineConfig({
  site: 'https://blog.cawcaw253.com',

  // ko = 기본 로케일. prefixDefaultLocale:false 이므로 /posts/<slug>/ 가
  // 접두사 없이 유지된다 => 기존 Chirpy 퍼머링크 그대로 보존.
  i18n: {
    locales: ['ko', 'en', 'ja'],
    defaultLocale: 'ko',
    routing: {
      prefixDefaultLocale: false,
    },
  },

  // Astro 7 기본 프로세서(Satteri). remark/rehype 대신 mdast/hast 플러그인을 쓴다.
  // 다이어그램은 draw.io 로 미리 구워 이미지로 참조한다. diagram-theme 가
  // 그 이미지를 테마별 두 장으로 펼친다.
  //
  // kramdown-ial 은 Jekyll 에서 옮겨 온 글의 `{: .prompt-tip }` /
  // `![x](y){: style=... }` 를 해석한다. 원문을 고치지 않기 위한 것이다.
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriDiagramTheme, satteriKramdownIal, satteriWikiImage],
    }),
  },

  // `/sitemap-index.xml` + `/sitemap-0.xml` 을 만든다. `public/robots.txt` 가
  // 인덱스를 가리킨다.
  //
  // i18n 을 넘기면 각 URL 에 로케일 대안을 xhtml:link 로 달아 준다. 키 이름은
  // hreflang 값으로 나가므로 `LOCALE_TAGS` 와 같은 지역 없는 태그를 쓴다.
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'ko',
        locales: { ko: 'ko', en: 'en', ja: 'ja' },
      },
      // 피드는 문서가 아니라 구독 엔드포인트다. 색인 대상이 아니다.
      filter: (page) => !page.endsWith('/feed.xml'),
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
