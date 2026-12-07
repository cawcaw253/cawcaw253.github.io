/**
 * 글 본문의 다이어그램 이미지를 테마별 두 장으로 바꾼다.
 *
 * 마크다운에는 라이트 버전 하나만 적는다.
 *
 *   ![kube-proxy-flow](/diagrams/posts/kube-proxy-flow.ko.svg)
 *
 * 이것을 두 개의 <img> 로 펼쳐 CSS 가 테마에 맞는 쪽만 보여 주게 한다.
 *
 * 왜 이렇게 하는가: SVG 안의 색은 `<img>` 로 불러온 이상 CSS 로 건드릴 수
 * 없고, drawio 의 `--theme auto` 는 OS 의 prefers-color-scheme 를 따른다.
 * 이 사이트의 다크모드는 daisyUI 의 data-theme 수동 토글이라 둘이 어긋난다.
 * 그래서 빌드 때 두 벌을 굽고(`tools/drawio/render.mjs`) 여기서 바꿔 끼운다.
 *
 * `/diagrams/` 로 시작하는 이미지에만 적용된다. 기존 Chirpy 스크린샷
 * (`/images/...`)은 그대로 둔다.
 */
import { defineMdastPlugin } from 'satteri';

const DIAGRAM_PREFIX = '/diagrams/';

/** foo.ko.svg -> foo.ko.dark.svg */
function toDark(url) {
  return url.replace(/\.svg$/, '.dark.svg');
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const satteriDiagramTheme = defineMdastPlugin({
  name: 'satteri-diagram-theme',

  image(node) {
    if (!node.url?.startsWith(DIAGRAM_PREFIX) || !node.url.endsWith('.svg')) return;
    // 이미 다크 변형을 직접 가리킨 경우는 건드리지 않는다.
    if (node.url.endsWith('.dark.svg')) return;

    const alt = esc(node.alt ?? '');
    const light = esc(node.url);
    const dark = esc(toDark(node.url));

    return {
      type: 'html',
      value:
        `<img src="${light}" alt="${alt}" loading="lazy" decoding="async" class="diagram-light" />` +
        `<img src="${dark}" alt="${alt}" loading="lazy" decoding="async" class="diagram-dark" />`,
    };
  },
});
