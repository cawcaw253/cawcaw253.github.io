export const LOCALES = ['ko', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ko';

/** 언어 스위처에 표기할 이름. 각 언어는 그 언어로 적는다. */
export const LOCALE_NAMES: Record<Locale, string> = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
};

/**
 * <html lang>, hreflang, Intl 에 공통으로 쓰는 BCP-47 태그.
 *
 * 지역 서브태그(ko-KR, ja-JP)를 붙이지 않는 이유:
 *  - hreflang 을 지역까지 좁히면 다른 지역의 같은 언어 사용자에게
 *    매칭되지 않는다.
 *  - Pagefind 는 <html lang> 을 그대로 색인 이름으로 쓴다. 지역을 붙이면
 *    ko-kr / ja-jp 같은 색인이 생겨 i18n 코드와 어긋난다.
 *  - Intl 출력은 ko 와 ko-KR 이 동일하다(실측 확인). timeZone 은 아래
 *    formatDate 에서 명시하므로 지역 서브태그가 필요 없다.
 */
export const LOCALE_TAGS: Record<Locale, string> = {
  ko: 'ko',
  en: 'en',
  ja: 'ja',
};

export const ui = {
  ko: {
    'nav.posts': '글',
    'nav.diagrams': '다이어그램',
    'nav.tags': '태그',
    'nav.about': '소개',
    'nav.search': '검색',
    'site.tagline': 'Kubernetes 와 AWS 를 깊게 파는 기술 블로그',
    'feed.empty': '아직 글이 없습니다.',
    'feed.external': '외부 글',
    'feed.post': '글',
    'feed.diagram': '다이어그램',
    'diagrams.title': '다이어그램',
    'diagrams.lead': '인프라와 아키텍처를 그린 것들입니다.',
    'diagrams.empty': '아직 다이어그램이 없습니다.',
    'diagrams.count': '장',
    'diagrams.openOriginal': '원본 크기로 열기',
    'diagrams.sharedImage': '언어 중립 다이어그램입니다.',
    'diagrams.backToList': '다이어그램 목록',
    'post.untranslated': '이 글은 아직 이 언어로 번역되지 않아 원문을 보여 줍니다.',
    'tags.title': '태그',
    'tags.lead': '태그로 글과 다이어그램을 모아 봅니다.',
    'tags.empty': '태그가 없습니다.',
    'tags.itemCount': '개',
    'tags.taggedWith': '태그',
    'tags.all': '전체 태그',
    'search.title': '검색',
    'search.placeholder': '검색어를 입력하세요',
    'search.devNotice': '검색 색인은 프로덕션 빌드에서 생성됩니다. 로컬에서 확인하려면 npm run build 후 npm run preview 를 실행하세요.',
    'lang.label': '언어',
    'lang.unavailable': '이 언어로는 아직 제공되지 않습니다',
    'about.intro': '하는 일',
    'about.career': '경력',
    'about.links': '링크',
    'about.linkedinLead': '더 자세한 활동과 이력은 ',
    'about.linkedinTail': ' 에 정리해 두었습니다.',
    'about.activity': '하는 일',
    'about.present': '현재',
    'about.license': '이 블로그의 글과 그림은 출처를 밝히면 자유롭게 쓸 수 있습니다.',
    'about.licenseName': 'CC BY 4.0',
  },
  en: {
    'nav.posts': 'Posts',
    'nav.diagrams': 'Diagrams',
    'nav.tags': 'Tags',
    'nav.about': 'About',
    'nav.search': 'Search',
    'site.tagline': 'Digging into Kubernetes and AWS',
    'feed.empty': 'No posts yet.',
    'feed.external': 'External',
    'feed.post': 'Post',
    'feed.diagram': 'Diagram',
    'diagrams.title': 'Diagrams',
    'diagrams.lead': 'Infrastructure and architecture, drawn out.',
    'diagrams.empty': 'No diagrams yet.',
    'diagrams.count': 'figures',
    'diagrams.openOriginal': 'Open at full size',
    'diagrams.sharedImage': 'This diagram is language-neutral.',
    'diagrams.backToList': 'All diagrams',
    'post.untranslated': 'This post has not been translated yet, so the original is shown.',
    'tags.title': 'Tags',
    'tags.lead': 'Browse posts and diagrams by tag.',
    'tags.empty': 'No tags.',
    'tags.itemCount': 'items',
    'tags.taggedWith': 'Tagged',
    'tags.all': 'All tags',
    'search.title': 'Search',
    'search.placeholder': 'Type to search',
    'search.devNotice': 'The search index is built during a production build. Run npm run build then npm run preview to try it locally.',
    'lang.label': 'Language',
    'lang.unavailable': 'Not available in this language yet',
    'about.intro': 'What I do',
    'about.career': 'Experience',
    'about.links': 'Links',
    'about.linkedinLead': 'A fuller record of what I have worked on is on ',
    'about.linkedinTail': '.',
    'about.activity': 'What I do',
    'about.present': 'Present',
    'about.license': 'The writing and figures here are free to reuse with credit.',
    'about.licenseName': 'CC BY 4.0',
  },
  ja: {
    'nav.posts': '記事',
    'nav.diagrams': '図',
    'nav.tags': 'タグ',
    'nav.about': '概要',
    'nav.search': '検索',
    'site.tagline': 'Kubernetes と AWS を深掘りする技術ブログ',
    'feed.empty': 'まだ記事がありません。',
    'feed.external': '外部記事',
    'feed.post': '記事',
    'feed.diagram': '図',
    'diagrams.title': '図',
    'diagrams.lead': 'インフラとアーキテクチャを描いたものです。',
    'diagrams.empty': 'まだ図がありません。',
    'diagrams.count': '枚',
    'diagrams.openOriginal': '原寸で開く',
    'diagrams.sharedImage': '言語中立の図です。',
    'diagrams.backToList': '図の一覧',
    'post.untranslated': 'この記事はまだ翻訳されていないため、原文を表示しています。',
    'tags.title': 'タグ',
    'tags.lead': 'タグで記事と図をまとめて見ます。',
    'tags.empty': 'タグがありません。',
    'tags.itemCount': '件',
    'tags.taggedWith': 'タグ',
    'tags.all': 'すべてのタグ',
    'search.title': '検索',
    'search.placeholder': '検索キーワードを入力',
    'search.devNotice': '検索インデックスは本番ビルドで生成されます。ローカルで試すには npm run build のあと npm run preview を実行してください。',
    'lang.label': '言語',
    'lang.unavailable': 'この言語ではまだ利用できません',
    'about.intro': 'していること',
    'about.career': '経歴',
    'about.links': 'リンク',
    'about.linkedinLead': 'より詳しい活動と経歴は ',
    'about.linkedinTail': ' にまとめています。',
    'about.activity': '活動',
    'about.present': '現在',
    'about.license': 'このブログの文章と図は、出典を示せば自由に利用できます。',
    'about.licenseName': 'CC BY 4.0',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type UIKey = keyof (typeof ui)['ko'];

/** 번역 누락 시 기본 로케일로 폴백하는 t() 를 만든다. */
export function useTranslations(locale: Locale) {
  return function t(key: UIKey): string {
    return ui[locale][key] ?? ui[DEFAULT_LOCALE][key] ?? key;
  };
}

/** 로케일별 문자열 필드(문자열 또는 로케일 맵)를 해석한다. */
export function pickText(value: string | Partial<Record<Locale, string>>, locale: Locale): string {
  if (typeof value === 'string') return value;
  return value[locale] ?? value[DEFAULT_LOCALE] ?? Object.values(value)[0] ?? '';
}

/** ko 는 접두사 없음, 나머지는 /<locale> 접두사. */
export function localePath(locale: Locale, path = '/'): string {
  const clean = `/${path}`.replace(/\/+/g, '/');
  if (locale === DEFAULT_LOCALE) return clean;
  return `/${locale}${clean}`.replace(/\/$/, '') || `/${locale}`;
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  }).format(date);
}
