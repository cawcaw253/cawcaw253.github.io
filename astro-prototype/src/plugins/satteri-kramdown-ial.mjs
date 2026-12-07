/**
 * Chirpy(kramdown) 의 IAL — "inline attribute list" — 를 처리한다.
 *
 * 기존 글 13편은 Jekyll + Chirpy 로 쓰여 있어서 kramdown 전용 문법이 남아 있다.
 * 본문을 손으로 고치면 Obsidian 쪽 원문과 어긋나므로 렌더 타임에 해석한다.
 *
 * 처리하는 두 가지:
 *
 * 1. 프롬프트 블록
 *
 *        > 쿠버네티스란 명칭은 그리스어에서 유래했습니다.
 *        {: .prompt-tip }
 *
 *    CommonMark 에서 `{: ... }` 줄은 `>` 가 없어도 **앞 문단의 lazy
 *    continuation** 이라 blockquote 안의 text 노드 끝에 `\n{: .prompt-tip }`
 *    로 들어온다. 그래서 blockquote 를 보고 마지막 text 에서 떼어낸다.
 *    떼어낸 종류는 class 로 넘기고 색은 `global.css` 의 `.prompt-*` 가 잡는다.
 *
 * 2. 이미지 속성
 *
 *        ![VM](posts/20221019/vm.png){: style="max-width: 48%" .left}
 *
 *    같은 줄에 붙으므로 image 노드 **바로 다음 text 노드**의 머리에 온다.
 *    style / width / height 는 그대로, `.foo` 는 class 로 옮긴다.
 *
 *    이 경우만 `<img>` raw HTML 로 바꿔 끼운다. `data.hProperties.style` 로
 *    넘기면 Satteri 는 JSX 스타일 객체(`{ maxWidth: "48%" }`)로 정확히
 *    변환하지만 **Astro 가 그 prop 을 렌더하지 않고 버린다**. class 는
 *    남고 style 만 사라져서 Chirpy 가 좁혀 두던 이미지가 전부 100% 로
 *    커진다. 그래서 style 이 걸린 이미지는 HTML 을 직접 쓴다.
 *
 * 지원하지 않는 것: `{: .filepath}`, `{: file='...'}`. 마이그레이션한 글에는
 * 쓰이지 않았고(Chirpy 데모 글에만 있었다) 새 글은 쓸 이유가 없다.
 */
import { defineMdastPlugin } from 'satteri';
import { resolveImageUrl } from './satteri-wiki-image.mjs';

const PROMPT_KINDS = ['tip', 'info', 'warning', 'danger'];
const PROMPT_RE = new RegExp(`\\n\\{:\\s*\\.prompt-(${PROMPT_KINDS.join('|')})\\s*\\}[ \\t]*$`);
const IMAGE_IAL_RE = /^\{:([^}]*)\}/;

/** 넘겨도 되는 속성만 통과시킨다. on* 같은 것이 섞이면 안 된다. */
const ALLOWED_ATTRS = new Set(['style', 'width', 'height', 'title']);

/**
 * 따옴표는 곧은 것과 둥근 것을 모두 받는다.
 *
 * Astro 의 Satteri 래퍼가 `smartypants` 기본값 때문에
 * `features.smartPunctuation` 을 켜 둔다. 그래서 IAL 이 text 노드로 올 때
 * `style="..."` 의 따옴표가 이미 `“...”` 로 바뀌어 있다. 곧은 따옴표만
 * 받으면 style 이 전부 조용히 사라진다.
 */
const ATTR_RE = /([A-Za-z][\w-]*)\s*=\s*["'“‘]([^"'”’]*)["'”’]/g;

/** `style="max-width: 48%" .left #id` -> { style: '...', class: 'left' } */
function parseIal(body) {
  const props = {};
  const classes = [];

  for (const m of body.matchAll(ATTR_RE)) {
    const [, name, value] = m;
    if (ALLOWED_ATTRS.has(name.toLowerCase())) props[name.toLowerCase()] = value;
  }
  for (const m of body.matchAll(/(?:^|\s)\.([A-Za-z][\w-]*)/g)) classes.push(m[1]);
  const id = /(?:^|\s)#([A-Za-z][\w-]*)/.exec(body);

  if (classes.length) props.class = classes.join(' ');
  if (id) props.id = id[1];
  return props;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const satteriKramdownIal = defineMdastPlugin({
  name: 'satteri-kramdown-ial',

  blockquote(node, ctx) {
    const lastBlock = node.children?.at(-1);
    if (lastBlock?.type !== 'paragraph') return;

    const lastInline = lastBlock.children?.at(-1);
    if (lastInline?.type !== 'text') return;

    const m = PROMPT_RE.exec(lastInline.value);
    if (!m) return;

    ctx.setField(lastInline, 'value', lastInline.value.slice(0, m.index));
    ctx.setField(node, 'data', { hProperties: { class: `prompt prompt-${m[1]}` } });
  },

  paragraph(node, ctx) {
    const kids = node.children ?? [];

    for (let i = 0; i < kids.length - 1; i++) {
      const img = kids[i];
      if (img.type !== 'image') continue;

      const next = kids[i + 1];
      if (next.type !== 'text') continue;

      const m = IMAGE_IAL_RE.exec(next.value);
      if (!m) continue;

      const props = parseIal(m[1]);
      ctx.setField(next, 'value', next.value.slice(m[0].length));
      if (!Object.keys(props).length) continue;

      const attrs = Object.entries({
        src: resolveImageUrl(img.url),
        alt: img.alt ?? '',
        ...props,
        loading: 'lazy',
        decoding: 'async',
      })
        .map(([k, v]) => `${k}="${esc(v)}"`)
        .join(' ');

      ctx.replaceNode(img, { type: 'html', value: `<img ${attrs} />` });
    }
  },
});
