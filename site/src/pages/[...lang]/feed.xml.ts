import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getFeed } from '../../lib/feed';
import { localeStaticPaths } from '../../lib/paths';
import { LOCALE_TAGS, localePath, useTranslations, type Locale } from '../../i18n/ui';

/**
 * `/feed.xml`, `/en/feed.xml`, `/ja/feed.xml`.
 *
 * `/feed.xml` 은 Chirpy 가 쓰던 주소다. 기존 구독자가 그대로 쓰고 있으므로
 * 경로를 바꾸지 않는다 (Chirpy 는 Atom 이었고 이쪽은 RSS 2.0 인데, 리더는
 * 둘 다 읽는다).
 *
 * 항목은 글 + 외부 링크 + 다이어그램이다. 사이트 첫 화면의 타임라인과 같은
 * 것을 보여 주는 쪽이 구독자 기대에 맞는다. 외부 링크는 `link` 가 바로
 * 외부 주소로 나간다.
 *
 * guid 는 따로 넘기지 않는다. `@astrojs/rss` 의 항목 타입에 `guid` 가 없고
 * `link` 에서 `isPermaLink="true"` 로 만들어 주며, 그 값이 항목마다 고유하다.
 */
export const getStaticPaths = localeStaticPaths;

export async function GET(context: APIContext) {
  const locale = (context.props as { locale: Locale }).locale;
  const t = useTranslations(locale);
  const items = await getFeed(locale, { includeDiagrams: true });
  const site = context.site ?? new URL('https://blog.cawcaw253.com');
  const self = new URL(localePath(locale, '/feed.xml'), site).href;

  return rss({
    title: 'cawcaw253',
    description: t('site.tagline'),
    site,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: [
      `<language>${LOCALE_TAGS[locale]}</language>`,
      // 리더가 피드 자신의 주소를 알 수 있게 한다 (RSS 2.0 권장사항).
      `<atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
    ].join(''),
    items: items.map((item) => ({
      title: item.title,
      description: item.description,
      pubDate: item.date,
      // 외부 링크는 href 가 이미 절대 URL 이고, 내부 글은 사이트 기준 경로다.
      link: item.href,
      categories: item.tags,
    })),
  });
}
