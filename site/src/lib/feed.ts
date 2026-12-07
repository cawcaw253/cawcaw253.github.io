import { getCollection, type CollectionEntry } from 'astro:content';
import { DEFAULT_LOCALE, localePath, pickText, type Locale } from '../i18n/ui';
import manifest from '../generated/diagrams.json';

export type RenderedFigure = {
  src: string;
  /** 다크모드용 변형. 사이트 다크모드가 data-theme 수동 토글이라 미리 두 벌을 굽는다. */
  darkSrc: string;
  width: number;
  height: number;
  shared: boolean;
};
type Manifest = Record<string, { figures: Record<string, Record<string, RenderedFigure>> }>;
const svgs = manifest as Manifest;

export type FeedItem =
  | {
      kind: 'post';
      slug: string;
      title: string;
      description?: string;
      date: Date;
      tags: string[];
      categories: string[];
      href: string;
      /** 요청 로케일 번역이 없어 기본 로케일로 대체된 경우 */
      fallbackFrom?: Locale;
    }
  | {
      kind: 'external';
      slug: string;
      title: string;
      description?: string;
      date: Date;
      tags: string[];
      source: string;
      href: string;
    }
  | {
      kind: 'diagram';
      slug: string;
      title: string;
      description?: string;
      date: Date;
      tags: string[];
      href: string;
      cover?: RenderedFigure;
      figureCount: number;
    };

/**
 * externals / diagrams 는 전 페이지가 읽는데 항목 수가 적어 매번 다시 읽을
 * 이유가 없다. 비어 있을 때 Astro 가 getCollection 호출마다 경고를 찍기도
 * 해서(지금 둘 다 비어 있다) 빌드당 한 번만 읽는다.
 */
let externalsOnce: Promise<CollectionEntry<'externals'>[]> | undefined;
function getExternals() {
  externalsOnce ??= getCollection('externals');
  return externalsOnce;
}

let diagramsOnce: Promise<CollectionEntry<'diagrams'>[]> | undefined;
function getDiagramEntries() {
  diagramsOnce ??= getCollection('diagrams');
  return diagramsOnce;
}

/** posts 컬렉션 id 는 "<locale>/<slug>" 형태다. */
function splitId(id: string): { locale: Locale; slug: string } {
  const [locale, ...rest] = id.split('/');
  return { locale: locale as Locale, slug: rest.join('/') };
}

export async function getPostsByLocale(locale: Locale) {
  const all = await getCollection('posts', ({ data }) => !data.draft);

  const byLocale = new Map<string, CollectionEntry<'posts'>>();
  const fallbacks = new Map<string, CollectionEntry<'posts'>>();

  for (const entry of all) {
    const { locale: l, slug } = splitId(entry.id);
    if (l === locale) byLocale.set(slug, entry);
    else if (l === DEFAULT_LOCALE) fallbacks.set(slug, entry);
  }

  // 요청 로케일 번역이 있으면 그걸, 없으면 기본 로케일 원문을 쓴다.
  const slugs = new Set([...byLocale.keys(), ...fallbacks.keys()]);
  return [...slugs].map((slug) => {
    const translated = byLocale.get(slug);
    const entry = translated ?? fallbacks.get(slug)!;
    return { slug, entry, isFallback: !translated };
  });
}

/** 번역이 실제로 존재하는 로케일 목록 (언어 스위처 활성화 판단용) */
export async function getTranslatedLocales(slug: string): Promise<Locale[]> {
  const all = await getCollection('posts');
  return all.filter((e) => splitId(e.id).slug === slug && !e.data.draft).map((e) => splitId(e.id).locale);
}

/** 다이어그램 문서 목록. id 는 "<slug>/index" 형태다. */
export async function getDiagrams(locale: Locale) {
  const all = (await getDiagramEntries()).filter(({ data }) => !data.draft);

  return all
    .map((entry) => {
      const slug = entry.id.replace(/\/index$/, '');
      const figures = entry.data.figures
        .map((f) => ({ ...f, rendered: svgs[slug]?.figures?.[f.file]?.[locale] }))
        .filter((f): f is typeof f & { rendered: RenderedFigure } => Boolean(f.rendered));

      const coverFile = entry.data.cover ?? entry.data.figures[0]?.file;
      const cover = svgs[slug]?.figures?.[coverFile]?.[locale];

      return { slug, entry, figures, cover };
    })
    .filter((d) => d.figures.length > 0)
    .sort((a, b) => b.entry.data.date.getTime() - a.entry.data.date.getTime());
}

export async function getDiagramItems(locale: Locale): Promise<FeedItem[]> {
  const diagrams = await getDiagrams(locale);
  return diagrams.map(({ slug, entry, figures, cover }) => ({
    kind: 'diagram',
    slug,
    title: pickText(entry.data.title, locale),
    description: entry.data.description ? pickText(entry.data.description, locale) : undefined,
    date: entry.data.date,
    tags: entry.data.tags,
    href: localePath(locale, `/diagrams/${slug}`),
    cover,
    figureCount: figures.length,
  }));
}

/** 글 + 외부 링크 타임라인. 다이어그램은 별도 탭이므로 기본적으로 제외한다. */
export async function getFeed(locale: Locale, opts: { includeDiagrams?: boolean } = {}): Promise<FeedItem[]> {
  const posts = await getPostsByLocale(locale);
  const externals = await getExternals();

  const postItems: FeedItem[] = posts.map(({ slug, entry, isFallback }) => ({
    kind: 'post',
    slug,
    title: entry.data.title,
    description: entry.data.description,
    date: entry.data.date,
    tags: entry.data.tags,
    categories: entry.data.categories,
    href: localePath(locale, `/posts/${slug}`),
    ...(isFallback ? { fallbackFrom: DEFAULT_LOCALE } : {}),
  }));

  const externalItems: FeedItem[] = externals
    .filter(({ data }) => !data.locales || data.locales.includes(locale))
    .map(({ data }) => ({
      kind: 'external',
      slug: data.id,
      title: pickText(data.title, locale),
      description: data.description ? pickText(data.description, locale) : undefined,
      date: data.date,
      tags: data.tags,
      source: data.source,
      href: data.url,
    }));

  const items = [...postItems, ...externalItems];
  if (opts.includeDiagrams) items.push(...(await getDiagramItems(locale)));

  return items.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export type TagCount = { tag: string; count: number };

/** 글 + 외부 링크 + 다이어그램 전체에서 태그를 집계한다. */
export async function getAllTags(locale: Locale): Promise<TagCount[]> {
  const items = await getFeed(locale, { includeDiagrams: true });
  const counts = new Map<string, number>();

  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export async function getItemsByTag(locale: Locale, tag: string): Promise<FeedItem[]> {
  const items = await getFeed(locale, { includeDiagrams: true });
  return items.filter((i) => i.tags.includes(tag));
}
