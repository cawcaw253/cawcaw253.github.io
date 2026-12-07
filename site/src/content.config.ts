import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

const LOCALES = ['ko', 'en', 'ja'] as const;
const localeEnum = z.enum(LOCALES);

/**
 * 로케일별 문자열. 단일 문자열을 주면 모든 로케일에 공용으로 쓴다.
 *
 * 주의: z.record(enum, ...) 를 쓰면 Zod 가 모든 로케일 키를 필수로 요구한다.
 * 일부 언어만 번역한 항목을 허용해야 하므로 명시적 optional 객체로 둔다.
 */
const localeMap = z.object({
  ko: z.string().optional(),
  en: z.string().optional(),
  ja: z.string().optional(),
});
const i18nText = z.union([z.string(), localeMap]);

/**
 * 로컬 글. 파일 경로의 첫 세그먼트가 로케일이다.
 *   src/content/posts/ko/kubernetes-coredns.md  -> id: "ko/kubernetes-coredns"
 * 같은 slug 가 여러 로케일에 있으면 번역본으로 묶인다.
 */
const posts = defineCollection({
  loader: glob({ pattern: '*/**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

/**
 * 외부에 쓴 글. 메타데이터만 보관하고 상세 페이지는 만들지 않는다.
 * posts 와 같은 피드에 섞여 하나의 타임라인이 된다.
 */
const externals = defineCollection({
  loader: file('./src/content/externals.yml'),
  schema: z.object({
    id: z.string(),
    title: i18nText,
    description: i18nText.optional(),
    url: z.string().url(),
    date: z.coerce.date(),
    source: z.string(),
    tags: z.array(z.string()).default([]),
    /** 지정하면 해당 로케일에서만 노출. 비우면 전 로케일 노출. */
    locales: z.array(localeEnum).optional(),
  }),
});

/**
 * 다이어그램 문서. 글 페이지처럼 한 문서가 여러 장을 담는다.
 *   src/content/diagrams/<slug>/index.md
 *
 * SVG 경로는 tools/drawio/render.mjs 가 만든 매니페스트에서 가져오므로
 * 여기에는 적지 않는다. figures[].file 은 tools/drawio/figures.mjs 의
 * DOCS[slug].figures 에 등록된 이름과 일치해야 한다.
 */
const diagrams = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/diagrams' }),
  schema: z.object({
    title: i18nText,
    description: i18nText.optional(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    /** 갤러리 카드에 쓸 대표 장. 생략하면 figures[0]. */
    cover: z.string().optional(),
    figures: z
      .array(
        z.object({
          /** figures.mjs 에 등록된 장 이름. 예: '01-overview' */
          file: z.string(),
          caption: i18nText.optional(),
          note: i18nText.optional(),
        })
      )
      .min(1),
  }),
});

export const collections = { posts, externals, diagrams };
