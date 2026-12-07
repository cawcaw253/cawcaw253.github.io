/**
 * Chirpy 의 `img_cdn` 을 대체한다.
 *
 * 기존 글은 이미지를 이렇게 참조하고 있다:
 *   ![쿠버네티스 구조](posts/20221020/kubernetes-model-architecture.png)
 *
 * 이 앞에 붙는 접두사는 _config.yml 의 `img_cdn` 이다:
 *   img_cdn: 'https://blog.cawcaw253.com/images/'
 * 즉 실제 파일은 레포의 `images/posts/...` 에 있고 URL 은 `/images/...` 다.
 * (Chirpy 의 흔한 기본값인 `img_path: /assets/img` 가 아니다 — 이 블로그는
 *  img_cdn 을 쓰고 있어서 접두사가 다르다.)
 *
 * 덤으로 Obsidian 위키 임베드(`![[foo.png]]`)도 흡수한다. Satteri 가 그 문법을
 * image 노드로 만들어 주지 않으므로 text 단계에서 잡는다.
 */
import { defineMdastPlugin } from 'satteri';

export const IMG_BASE = '/images';

/** 외부 URL·루트 절대경로·data URI 는 건드리지 않는다. */
function isBare(url) {
  return !!url && !/^([a-z]+:)?\/\//i.test(url) && !url.startsWith('/') && !url.startsWith('data:') && !url.startsWith('#');
}

/**
 * 상대 경로 이미지에 `/images` 접두사를 붙인다. 그 외는 그대로 둔다.
 * `satteri-kramdown-ial` 도 같은 규칙을 써야 하므로 밖으로 뺀다.
 */
export function resolveImageUrl(url) {
  return isBare(url) ? `${IMG_BASE}/${url.replace(/^\.\//, '')}` : url;
}

export const satteriWikiImage = defineMdastPlugin({
  name: 'satteri-wiki-image',

  image(node, ctx) {
    const url = resolveImageUrl(node.url);
    if (url !== node.url) ctx.setField(node, 'url', url);
  },

  // Obsidian: ![[posts/foo/bar.png]] 또는 ![[bar.png|500]]
  text(node) {
    const m = /^!\[\[([^\]|]+?)(?:\|(\d+))?\]\]$/.exec(node.value.trim());
    if (!m) return;

    const [, rawPath, width] = m;
    const url = resolveImageUrl(rawPath);
    const alt = rawPath.split('/').pop().replace(/\.[^.]+$/, '');

    return {
      type: 'html',
      value: `<img src="${url}" alt="${alt}"${width ? ` width="${width}"` : ''} loading="lazy" decoding="async" />`,
    };
  },
});
