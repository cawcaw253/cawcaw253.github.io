/**
 * .drawio XML 빌더.
 *
 * 손으로 XML 을 쓰면 좌표와 연결점 문자열을 전부 직접 관리해야 해서 6장을
 * 유지하기 어렵다. 선언적 스펙에서 XML 을 찍어내고, 아이콘 이름·연결점
 * 같은 반복은 헬퍼로 묶는다.
 *
 * 핵심 설계: 선이 겹치거나 교차하지 않게 **고정 연결점**을 명시한다.
 * draw.io 의 orthogonalEdgeStyle 은 X자 교차는 피해 주지만, 같은 경로를
 * 타는 두 선을 분리해 주지는 않는다 (한 줄처럼 포개져 보인다).
 * exitX/exitY/entryX/entryY 로 출입구를 다르게 못박으면 분리된다.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * 아이콘은 draw.io 내장 스텐실(`mxgraph.aws4.*`)을 쓰지 **않는다.**
 *
 * draw.io 32.8.0 에 들어있는 AWS 스텐실은 aws4(2019 세대)까지다
 * (aws / aws2 / aws3 / aws4 만 존재하고 aws24 / aws25 는 없다).
 * 그 세대는 **평면 배경 + 검은 선** 이라 요즘 AWS 문서의 아이콘과 다르다.
 *
 * 그래서 최신 세대 아이콘(그라데이션 배경 + 흰 선)을 `icons/` 에 두고
 * `shape=image` + data URI 로 박는다. 임의 아이콘을 쓸 수 있고
 * `--embed-svg-images` 와 함께 자체 완결 SVG 가 된다.
 *
 * 출처: Python `diagrams` 패키지가 번들한 AWS 공식 아키텍처 아이콘.
 * 교체하려면 같은 파일명으로 덮어쓰면 된다 (코드 수정 불필요).
 */
export const ICON = {
  alb: 'alb',
  nat: 'nat',
  igw: 'igw',
  fargate: 'fargate',
  aurora: 'aurora',
  eks: 'eks',
  ec2: 'ec2',
  bucket: 's3',
  ecr: 'ecr',
  user: 'user',
  bedrock: 'bedrock',
  azure: 'azure',
  k8sPod: 'k8s-pod',
  k8sSvc: 'k8s-svc',
  k8sProxy: 'k8s-kproxy',
  k8sApi: 'k8s-api',
  k8sDns: 'k8s-dns',
};

const iconCache = new Map();

/**
 * 현재 렌더 중인 테마. render.mjs 가 테마별 패스 전에 설정한다.
 *
 * 검은 선화 아이콘(User, Internet Gateway)은 다크 배경에서 묻히므로
 * `<name>.dark.png` 가 있으면 그걸 쓴다. 유채색 아이콘은 변형이 없으므로
 * 자동으로 원본으로 떨어진다. 변형은 make-dark-icons.py 로 만든다.
 */
let currentTheme = 'light';

export function setIconTheme(theme) {
  currentTheme = theme;
}

/** 아이콘 PNG 를 base64 data URI 로. 파일이 없으면 즉시 실패시킨다. */
function iconDataUri(name) {
  const key = `${currentTheme}:${name}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const candidates =
    currentTheme === 'dark'
      ? [join(HERE, 'icons', `${name}.dark.png`), join(HERE, 'icons', `${name}.png`)]
      : [join(HERE, 'icons', `${name}.png`)];

  for (const path of candidates) {
    try {
      const uri = `data:image/png,${readFileSync(path).toString('base64')}`;
      iconCache.set(key, uri);
      return uri;
    } catch {
      /* 다음 후보 */
    }
  }
  throw new Error(`아이콘 파일이 없습니다: tools/drawio/icons/${name}.png`);
}

/** AWS 2023 팔레트 */
export const C = {
  net: '#8C4FFF',
  compute: '#ED7100',
  db: '#C925D1',
  storage: '#7AA116',
  grey: '#5A6B86',
  green: '#16A34A',
  anthropic: '#D97757',
  openai: '#412991',
  azure: '#0078D4',
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * 노드 좌표 레지스트리.
 *
 * 화살표가 "마주보는 면"에 닿게 하고, 한 대상에 여러 개가 들어올 때 변을
 * n+1 등분해 나눠 붙이려면 양 끝 노드의 위치를 알아야 한다. 그래서 노드를
 * 만들 때마다 기하를 기록해 두고, mxfile() 에서 엣지를 해석할 때 쓴다.
 *
 * 좌표는 부모 기준 상대값이므로 부모를 따라 올라가며 절대값으로 바꾼다.
 */
let registry = new Map();

function register(id, box) {
  registry.set(id, box);
}

/** 부모 체인을 따라 절대 좌표 박스를 구한다. */
function absBox(id) {
  let box = registry.get(id);
  if (!box) return null;
  let { x, y } = box;
  let parent = box.parent;
  while (parent && parent !== '1') {
    const p = registry.get(parent);
    if (!p) break;
    x += p.x;
    y += p.y;
    parent = p.parent;
  }
  return { x, y, w: box.w, h: box.h, cx: x + box.w / 2, cy: y + box.h / 2 };
}

/**
 * 리소스 아이콘 노드.
 * @param {string} o.resIcon ICON 맵의 키 (= icons/<name>.png)
 * @param {string} [o.fill]  내장 스텐실 시절의 배경색. 이미지 아이콘은
 *                           자체 배경을 가지므로 무시된다 (호출부 호환용).
 */
export function icon({ id, label, resIcon, x, y, w = 72, h = 72, parent = '1' }) {
  register(id, { x, y, w, h, parent });
  const style = [
    'shape=image',
    'html=1',
    'imageAspect=1',
    'aspect=fixed',
    'verticalLabelPosition=bottom',
    'verticalAlign=top',
    'align=center',
    'labelBackgroundColor=none',
    // fontColor 를 지정하지 않는다. 명시한 색은 --theme dark 가 덮지 못해
    // 다크모드에서 어두운 글씨가 어두운 배경에 남는다.
    'fontSize=11',
    'fontStyle=0',
    `image=${iconDataUri(resIcon)}`,
  ].join(';');
  return `<mxCell id="${id}" value="${esc(label)}" style="${style};" vertex="1" parent="${parent}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
}

/** 아이콘이 없는 서비스용 색 타일 (예: Amazon Bedrock, Anthropic, OpenAI). */
export function tile({ id, label, short, fill, x, y, w = 56, h = 56, parent = '1' }) {
  register(id, { x, y, w, h, parent });
  const style = [
    'rounded=1',
    'arcSize=20',
    'html=1',
    'whiteSpace=wrap',
    `fillColor=${fill}`,
    'strokeColor=none',
    'fontColor=#ffffff',
    'fontSize=16',
    'fontStyle=1',
    // verticalLabelPosition=bottom 으로 두면 short 가 타일 **밖 아래**로
    // 빠져서, 아래에 따로 둔 label 과 겹쳐 두 글자가 포개져 보였다.
    // middle 로 둬야 타일 안에 들어간다.
    'verticalLabelPosition=middle',
    'verticalAlign=middle',
    'labelPosition=center',
    'align=center',
  ].join(';');
  // short 는 타일 안, label 은 타일 밖(아래)에 둔다.
  return (
    `<mxCell id="${id}" value="${esc(short)}" style="${style};" vertex="1" parent="${parent}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>` +
    `<mxCell id="${id}-lbl" value="${esc(label)}" style="text;html=1;align=center;verticalAlign=top;fontSize=11;" vertex="1" parent="${parent}"><mxGeometry x="${x - 30}" y="${y + h + 2}" width="${w + 60}" height="18" as="geometry"/></mxCell>`
  );
}

/** 그룹(컨테이너). grIcon 을 주면 좌상단에 그룹 아이콘이 붙는다. */
export function group({ id, label, x, y, w, h, stroke, fill = 'none', grIcon, parent = '1', fontColor }) {
  register(id, { x, y, w, h, parent });
  const style = [
    'points=[[0,0],[0.25,0],[0.5,0],[0.75,0],[1,0],[1,0.25],[1,0.5],[1,0.75],[1,1],[0.75,1],[0.5,1],[0.25,1],[0,1],[0,0.75],[0,0.5],[0,0.25]]',
    'outlineConnect=0',
    'gradientColor=none',
    'html=1',
    'whiteSpace=wrap',
    'fontSize=12',
    'fontStyle=0',
    'container=1',
    'collapsible=0',
    'pointerEvents=0',
    'recursiveResize=0',
    'shape=mxgraph.aws4.group',
    grIcon ? `grIcon=mxgraph.aws4.${grIcon}` : '',
    `strokeColor=${stroke}`,
    `fillColor=${fill}`,
    'verticalAlign=top',
    'align=left',
    'spacingLeft=30',
    `fontColor=${fontColor ?? stroke}`,
    'dashed=0',
  ]
    .filter(Boolean)
    .join(';');
  return `<mxCell id="${id}" value="${esc(label)}" style="${style};" vertex="1" parent="${parent}"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
}

/**
 * 엣지 선언. 실제 XML 은 mxfile() 이 만든다.
 *
 * 연결점을 직접 주지 않으면 자동으로 계산한다.
 *  - **마주보는 면**: 두 노드 중심의 상대 위치로 어느 변에 붙을지 정한다.
 *  - **n+1 등분**: 같은 변으로 들어오는 엣지가 n 개면 1/(n+1) .. n/(n+1)
 *    지점에 나눠 붙인다. 2개면 1/3, 2/3. 나가는 쪽도 같다.
 *  - 순서는 상대 노드의 수직(또는 수평) 위치로 정렬해 선이 교차하지 않게 한다.
 *
 * `exit` / `entry` 를 명시하면 그 값을 그대로 쓴다. `points` 로 경유점도
 * 지정할 수 있다.
 */
export function connect({
  id,
  from,
  to,
  label = '',
  color = '#545B64',
  dashed = false,
  exit,
  entry,
  points,
  /**
   * 수직 채널 x 좌표(절대값). 랭크를 바꿔 타는 엣지 여러 개가 같은 x 로
   * 내려와 겹칠 때, 각각 다른 채널을 줘서 분리한다. 연결점 분배는 양 끝만
   * 떨어뜨리므로 가운데 구간은 이 옵션이 필요하다.
   */
  channel,
  parent = '1',
}) {
  return { __edge: true, id, from, to, label, color, dashed, exit, entry, points, channel, parent };
}

/** 하위 호환용 별칭. */
export const edge = connect;

/** 두 박스의 상대 위치로 (출발 변, 도착 변) 을 고른다. */
function sides(a, b) {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  // 수평 거리가 더 크면 좌우로, 아니면 상하로 붙인다.
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? ['right', 'left'] : ['left', 'right'];
  }
  return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
}

/** 변 이름 + 비율 -> [x, y] 연결점. */
function pointOn(side, f) {
  if (side === 'left') return [0, f];
  if (side === 'right') return [1, f];
  if (side === 'top') return [f, 0];
  return [f, 1];
}

/** 같은 변을 쓰는 엣지들을 n+1 등분해 나눠 붙인다. */
function distribute(items, side) {
  // 변이 수직(left/right)이면 상대 노드의 y 로, 수평이면 x 로 정렬한다.
  const vertical = side === 'left' || side === 'right';
  items.sort((p, q) => (vertical ? p.otherCy - q.otherCy : p.otherCx - q.otherCx));
  const n = items.length;
  items.forEach((it, i) => {
    it.fraction = (i + 1) / (n + 1);
  });
}

/** 엣지 스펙 목록을 해석해 연결점을 채운다. */
function resolveEdges(specs) {
  const byTargetSide = new Map();
  const bySourceSide = new Map();
  const resolved = [];

  for (const spec of specs) {
    const a = absBox(spec.from);
    const b = absBox(spec.to);
    // 좌표를 모르면(그룹 밖 참조 등) 자동 계산을 포기하고 기본 경로를 쓴다.
    if (!a || !b) {
      resolved.push({ spec, exitSide: null, entrySide: null });
      continue;
    }

    const [exitSide, entrySide] = sides(a, b);
    const item = { spec, exitSide, entrySide, a, b };
    resolved.push(item);

    if (!spec.entry) {
      const key = `${spec.to}:${entrySide}`;
      if (!byTargetSide.has(key)) byTargetSide.set(key, []);
      byTargetSide.get(key).push({ item, otherCx: a.cx, otherCy: a.cy, which: 'entry' });
    }
    if (!spec.exit) {
      const key = `${spec.from}:${exitSide}`;
      if (!bySourceSide.has(key)) bySourceSide.set(key, []);
      bySourceSide.get(key).push({ item, otherCx: b.cx, otherCy: b.cy, which: 'exit' });
    }
  }

  for (const [key, items] of byTargetSide) distribute(items, key.split(':').pop());
  for (const [key, items] of bySourceSide) distribute(items, key.split(':').pop());

  for (const group of [byTargetSide, bySourceSide]) {
    for (const items of group.values()) {
      for (const it of items) {
        const side = it.which === 'entry' ? it.item.entrySide : it.item.exitSide;
        it.item[it.which] = pointOn(side, it.fraction);
      }
    }
  }

  return resolved;
}

/** 해석된 엣지 하나를 XML 로. */
function edgeXml(item) {
  const { spec } = item;
  const exit = spec.exit ?? item.exit;
  const entry = spec.entry ?? item.entry;

  const parts = [
    'edgeStyle=orthogonalEdgeStyle',
    'rounded=1',
    'html=1',
    'endArrow=blockThin',
    'endFill=1',
    `strokeColor=${spec.color}`,
    'fontSize=11',
    // 교차가 남는 경우 어느 선이 넘어가는지 보이게 한다.
    'jumpStyle=arc',
    'jumpSize=10',
  ];
  if (spec.dashed) parts.push('dashed=1');
  if (exit) parts.push(`exitX=${exit[0]}`, `exitY=${exit[1]}`, 'exitDx=0', 'exitDy=0');
  if (entry) parts.push(`entryX=${entry[0]}`, `entryY=${entry[1]}`, 'entryDx=0', 'entryDy=0');

  // channel 이 있으면 두 노드 중간 높이에 경유점을 하나 박아 그 x 를 지나게 한다.
  const pts =
    spec.points ??
    (spec.channel !== undefined && item.a && item.b
      ? [[spec.channel, Math.round((item.a.cy + item.b.cy) / 2)]]
      : null);

  const geo = pts?.length
    ? `<mxGeometry relative="1" as="geometry"><Array as="points">${pts
        .map(([px, py]) => `<mxPoint x="${px}" y="${py}"/>`)
        .join('')}</Array></mxGeometry>`
    : '<mxGeometry relative="1" as="geometry"/>';

  return `<mxCell id="${spec.id}" value="${esc(spec.label)}" style="${parts.join(';')};" edge="1" parent="${spec.parent}" source="${spec.from}" target="${spec.to}">${geo}</mxCell>`;
}

/**
 * 전체 파일로 감싼다.
 *
 * cells 는 문자열(노드 XML)과 connect() 가 만든 엣지 스펙이 섞인 배열이다.
 * 여기서 엣지를 한꺼번에 해석해야 "한 대상에 몇 개가 들어오는지" 를 알 수
 * 있다. 해석이 끝나면 레지스트리를 비워 다음 다이어그램과 섞이지 않게 한다.
 */
export function mxfile(name, cells, { width = 1100, height = 700 } = {}) {
  const specs = cells.filter((c) => c && typeof c === 'object' && c.__edge);
  const nodeXml = cells.filter((c) => typeof c === 'string');
  const edgeXmls = resolveEdges(specs).map(edgeXml);
  cells = [...nodeXml, ...edgeXmls];
  registry = new Map();
  return `<mxfile host="app.diagrams.net" type="device">
  <diagram id="${name}" name="${name}">
    <mxGraphModel dx="1400" dy="900" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="${width}" pageHeight="${height}" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        ${cells.join('\n        ')}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
`;
}
