/**
 * 다이어그램 정의. 갤러리 문서(DOCS)와 글 본문 그림(POST_FIGURES) 둘 다.
 *
 * 라벨은 `${key}` 자리표시자로 두고 render.mjs 가 labels.json 에서
 * 로케일별로 치환한다. 구조 정의는 장당 하나뿐이다.
 */
import { ICON, connect, group, icon, mxfile } from './build.mjs';

const L = (k) => `\${${k}}`;

/**
 * 갤러리 문서 정의.
 *
 * 지금은 비어 있다. 프로토타입 때 넣어 둔 가상의 아키텍처 세 개를 지웠다.
 * 추가하려면 figure 함수를 쓰고 아래에 등록한 뒤,
 * `src/content/diagrams/<slug>/index.md` 를 만들어 figures[].file 이름을
 * 여기 등록한 이름과 맞춘다.
 *
 * localized: true 면 로케일별 SVG 3장, false 면 언어 중립 1장.
 */
export const DOCS = {};

// ====================================================================
// 글 본문에 들어가는 다이어그램.
//
// 마크다운 코드블록으로는 draw.io 를 렌더할 수 없다. 그래서 여기서 미리
// SVG 로 굽고 글에서는 이미지로 참조한다. 마크다운이 이미 로케일별로
// 나뉘어 있으므로(posts/ko, posts/en) 각 글이 자기 로케일 SVG 를 가리킨다.
// ====================================================================

function kubeProxyFlow() {
  const cells = [
    // client 는 ipt 와, api 는 kp 와 중심 y 를 맞춘다. 10px 만 어긋나도
    // 직교 라우터가 보기 싫은 작은 꺾임을 넣는다.
    icon({ id: 'client', label: L('client'), resIcon: ICON.user, x: 40, y: 150 }),
    icon({ id: 'api', label: L('apiserver'), resIcon: ICON.k8sApi, x: 40, y: 330 }),

    group({
      id: 'node',
      label: L('workerNode'),
      x: 270,
      y: 40,
      w: 620,
      h: 420,
      stroke: '#326CE5',
      fill: '#F3F7FE',
      fontColor: '#2451A8',
    }),

    icon({ id: 'kp', label: L('kubeProxy'), resIcon: ICON.k8sProxy, x: 60, y: 290, parent: 'node' }),
    icon({ id: 'ipt', label: L('iptables'), resIcon: ICON.k8sSvc, x: 60, y: 110, parent: 'node' }),
    icon({ id: 'pod1', label: 'Pod A', resIcon: ICON.k8sPod, x: 440, y: 60, parent: 'node' }),
    icon({ id: 'pod2', label: 'Pod B', resIcon: ICON.k8sPod, x: 440, y: 250, parent: 'node' }),

    connect({ id: 'e1', from: 'client', to: 'ipt', label: L('clusterIp') }),
    connect({ id: 'e2', from: 'api', to: 'kp', label: L('watchEp'), dashed: true }),
    connect({ id: 'e3', from: 'kp', to: 'ipt', label: L('syncRules') }),
    connect({ id: 'e4', from: 'ipt', to: 'pod1', label: 'DNAT' }),
    connect({ id: 'e5', from: 'ipt', to: 'pod2' }),
  ];
  return mxfile('kube-proxy-flow', cells, { width: 960, height: 520 });
}

function corednsQuery() {
  const cells = [
    icon({ id: 'pod', label: L('appPod'), resIcon: ICON.k8sPod, x: 40, y: 90 }),
    icon({ id: 'svc', label: L('kubeDns'), resIcon: ICON.k8sSvc, x: 280, y: 90 }),

    group({
      id: 'cd',
      label: L('coredns'),
      x: 510,
      y: 30,
      w: 280,
      h: 260,
      stroke: '#326CE5',
      fill: '#F3F7FE',
      fontColor: '#2451A8',
    }),
    icon({ id: 'c1', label: 'replica 1', resIcon: ICON.k8sDns, x: 100, y: 45, parent: 'cd' }),
    icon({ id: 'c2', label: 'replica 2', resIcon: ICON.k8sDns, x: 100, y: 150, parent: 'cd' }),

    // up 은 c1 과 중심 y 를 맞춰 외부 도메인 선을 직선으로 만든다.
    icon({ id: 'up', label: L('upstream'), resIcon: ICON.igw, x: 880, y: 75 }),

    connect({ id: 'e1', from: 'pod', to: 'svc', label: L('nsQuery') }),
    connect({ id: 'e2', from: 'svc', to: 'c1' }),
    connect({ id: 'e3', from: 'svc', to: 'c2' }),
    connect({ id: 'e4', from: 'c1', to: 'up', label: L('externalDomain'), dashed: true }),
  ];
  return mxfile('coredns-query', cells, { width: 1010, height: 330 });
}

/**
 * Kuberix 이력 옆에 붙는 그림. Spring Boot 앱을 Kubernetes 로 옮긴 일을
 * 가리킨다.
 *
 * 소개 페이지의 이미지 칸은 넓어도 300px 안쪽이라 노드를 네 개로 묶었다.
 * 아키텍처를 설명하려는 그림이 아니라 "무엇을 했는지" 를 한눈에 보이려는
 * 그림이므로, 늘리는 대신 줄였다.
 */
function kuberixK8s() {
  const cells = [
    icon({ id: 'cli', label: L('client'), resIcon: ICON.user, x: 20, y: 110 }),

    group({
      id: 'k8s',
      label: L('k8sBox'),
      x: 170,
      y: 20,
      w: 330,
      h: 270,
      stroke: '#326CE5',
      fill: '#F3F7FE',
      fontColor: '#2451A8',
    }),
    // svc 는 cli 와 중심 y 를 맞춘다. 10px 만 어긋나도 직교 라우터가 꺾임을 넣는다.
    icon({ id: 'svc', label: L('svcEntry'), resIcon: ICON.k8sSvc, x: 40, y: 90, parent: 'k8s' }),
    icon({ id: 'pod1', label: L('springPod'), resIcon: ICON.k8sPod, x: 210, y: 20, parent: 'k8s' }),
    icon({ id: 'pod2', label: L('springPod'), resIcon: ICON.k8sPod, x: 210, y: 160, parent: 'k8s' }),

    connect({ id: 'e1', from: 'cli', to: 'svc' }),
    connect({ id: 'e2', from: 'svc', to: 'pod1' }),
    connect({ id: 'e3', from: 'svc', to: 'pod2' }),
  ];
  return mxfile('kuberix-k8s', cells, { width: 520, height: 310 });
}

/**
 * 소개 페이지 등 글이 아닌 곳에서 쓰는 그림.
 * `public/diagrams/site/<name>.<locale>[.dark].svg` 로 나간다.
 */
export const SITE_FIGURES = [['kuberix-k8s', kuberixK8s]];

/** 글 본문용. 전부 로케일별로 굽는다. */
export const POST_FIGURES = [
  ['kube-proxy-flow', kubeProxyFlow],
  ['coredns-query', corednsQuery],
];
