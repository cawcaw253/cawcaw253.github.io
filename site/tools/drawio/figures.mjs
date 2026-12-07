/**
 * 다이어그램 정의. 갤러리 문서(DOCS)와 글 본문 그림(POST_FIGURES) 둘 다.
 *
 * 라벨은 `${key}` 자리표시자로 두고 render.mjs 가 labels.json 에서
 * 로케일별로 치환한다. 구조 정의는 장당 하나뿐이다.
 */
import { ICON, connect, group, icon, mxfile, tile } from './build.mjs';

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
 * 글 하나의 DNS 질의와 하나의 연결이 어떻게 처리되는지. 맵을 채우는 경로(①)와
 * 그 맵을 읽는 경로(②)가 분리되어 있다는 것이 논지다.
 *
 * 배치는 같은 주제로 발행한 AWS Guide 아티클의 ASCII 원도를 그대로 옮긴
 * 것이다 — Pod 상자와 Node 상자를 좌우에 두고, Node 안에서
 * dnsproxy -> CoreDNS -> eBPF map 이 수직으로 내려가고, 트래픽 경로는 그
 * 아래에 따로 둔다. `[1]`~`[4]` 마커도 원도와 같은 자리에 붙여 글 본문의
 * 번호 설명과 1:1 로 맞춘다. 원도에 없는 Route 53 Resolver 는 박스로 그리지
 * 않고(캐시 미스일 때만 가므로) 본문 설명으로 남긴다.
 *
 * 좌표 메모:
 *  - Node 안의 수직 체인은 전부 중심 x=440 이다. 10px 만 어긋나도 직교
 *    라우터가 꺾임을 넣는다. 아이콘(72)과 타일(120)의 폭이 달라 rel x 를
 *    따로 계산해 둔 값이다.
 *  - appq 와 npa 는 중심 y=98, appt 와 probe 는 중심 y=408 로 맞춰 Pod ->
 *    Node 를 건너는 두 선이 수평 직선이 된다.
 *  - map 은 label 을 비우고 글자를 타일 안(short)에 넣었다. tile() 은 label
 *    을 타일 **아래** 중앙에 두는데, 그 자리가 map -> probe 수직 통로
 *    (x=440)라서 글자와 선이 겹친다. 통로는 직선으로 둬야 하므로 비킬 수
 *    있는 쪽이 글자다. `[3]` 과 수명 설명은 들어오는 엣지 라벨로 옮겼다.
 */
function npaFqdnTtl() {
  const BOX = { stroke: '#326CE5', fill: '#F3F7FE', fontColor: '#2451A8' };

  const cells = [
    group({ id: 'pod', label: L('podBox'), x: 20, y: 20, w: 240, h: 570, ...BOX }),
    icon({ id: 'appq', label: L('appPod'), resIcon: ICON.k8sPod, x: 60, y: 42, parent: 'pod' }),
    icon({ id: 'appt', label: L('appPod'), resIcon: ICON.k8sPod, x: 60, y: 427, parent: 'pod' }),

    group({ id: 'node', label: L('nodeBox'), x: 320, y: 20, w: 500, h: 570, ...BOX }),
    tile({ id: 'npa', label: L('npaProxy'), short: 'NPA', fill: '#7D3AC1', x: 60, y: 50, w: 120, parent: 'node' }),
    icon({ id: 'cdns', label: L('corednsAuto'), resIcon: ICON.k8sPod, x: 84, y: 150, parent: 'node' }),
    tile({ id: 'map', label: '', short: 'eBPF map', fill: '#D39E00', x: 60, y: 300, w: 120, parent: 'node' }),
    tile({ id: 'probe', label: L('ebpfProbe'), short: 'eBPF', fill: '#D39E00', x: 55, y: 435, w: 130, parent: 'node' }),
    tile({ id: 'ok', label: L('reachDest'), short: 'ACCEPT', fill: '#28A745', x: 320, y: 390, w: 96, parent: 'node' }),
    tile({ id: 'no', label: L('synDropped'), short: 'DENY', fill: '#C82333', x: 320, y: 480, w: 96, parent: 'node' }),

    connect({ id: 'q1', from: 'appq', to: 'npa', label: L('dnsQueryStep') }),
    connect({ id: 'q2', from: 'npa', to: 'cdns' }),
    connect({ id: 'q3', from: 'cdns', to: 'map', label: L('writeResolvedIp') }),
    // appq 의 오른쪽 변을 q1(나가는 선)과 함께 쓴다. distribute() 는 나가는
    // 쪽과 들어오는 쪽을 따로 묶으므로 둘 다 "그 변의 유일한 엣지" 가 되어
    // 정중앙에 붙고 **한 선으로 겹쳐 그려진다**. q1 은 npa 와 중심 y 가 같아야
    // 수평 직선이 되니 0.5 를 유지하고, 비키는 쪽은 이 응답선이다.
    connect({ id: 'q4', from: 'map', to: 'appq', label: L('dnsResponse'), dashed: true, entry: [1, 0.85] }),

    connect({ id: 'f1', from: 'appt', to: 'probe', label: L('trafficStep') }),
    connect({ id: 'f2', from: 'probe', to: 'ok', label: L('entryAlive') }),
    connect({ id: 'f3', from: 'probe', to: 'no', label: L('entryExpired') }),
    connect({ id: 'f4', from: 'map', to: 'probe', label: L('mapLookup'), dashed: true }),
  ];
  return mxfile('npa-fqdn-ttl', cells, { width: 850, height: 610 });
}

/** 글 본문용. 전부 로케일별로 굽는다. */
export const POST_FIGURES = [
  ['kube-proxy-flow', kubeProxyFlow],
  ['coredns-query', corednsQuery],
  ['npa-fqdn-ttl', npaFqdnTtl],
];
