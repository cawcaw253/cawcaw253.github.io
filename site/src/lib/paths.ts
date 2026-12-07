import { DEFAULT_LOCALE, LOCALES, type Locale } from '../i18n/ui';

/**
 * [...lang] rest 파라미터로 세 로케일을 한 템플릿에서 생성한다.
 * ko 는 undefined 를 넘겨 접두사 없는 루트 경로(/, /posts/...)를 만든다.
 * => 기존 Chirpy URL 이 그대로 유지되고 템플릿 중복도 없다.
 */
export function localeStaticPaths() {
  return LOCALES.map((locale) => ({
    params: { lang: locale === DEFAULT_LOCALE ? undefined : locale },
    props: { locale } as { locale: Locale },
  }));
}
