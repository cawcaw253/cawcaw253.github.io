/**
 * 갤러리 다이어그램 정의.
 *
 * 라벨은 `${key}` 자리표시자로 두고 render.mjs 가 labels.json 에서
 * 로케일별로 치환한다. 구조 정의는 장당 하나뿐이다.
 */
import { C, ICON, connect, group, icon, mxfile, tile } from './build.mjs';

const L = (k) => `\${${k}}`;

// ---------------------------------------------------------------- eks-multi-az
function eksOverview() {
  const cells = [
    // y 좌표를 맞춰 직선이 될 수 있는 쌍을 실제로 직선으로 만든다.
    // igw / alb / ngA 는 중심 y 161, cp / ngB 는 중심 y 371 에 정렬했다.
    // 어긋나 있으면 직교 라우터가 불필요한 꺾임을 만든다.
    icon({ id: 'igw', label: L('igw'), resIcon: ICON.igw, fill: C.net, x: 40, y: 125 }),

    group({ id: 'vpc', label: L('vpc'), x: 200, y: 40, w: 800, h: 450, stroke: C.net, grIcon: 'group_vpc2' }),

    icon({ id: 'alb', label: L('alb'), resIcon: ICON.alb, fill: C.net, x: 60, y: 85, parent: 'vpc' }),
    icon({ id: 'cp', label: L('controlplane'), resIcon: ICON.eks, fill: C.compute, x: 60, y: 295, parent: 'vpc' }),

    group({
      id: 'azA',
      label: `${L('az')} A`,
      x: 440,
      y: 40,
      w: 300,
      h: 150,
      stroke: '#00A4A6',
      fill: '#F2F8FD',
      grIcon: 'group_security_group',
      parent: 'vpc',
    }),
    icon({ id: 'ngA', label: L('nodegroup'), resIcon: ICON.ec2, fill: C.compute, x: 120, y: 45, parent: 'azA' }),

    group({
      id: 'azB',
      label: `${L('az')} B`,
      x: 440,
      y: 250,
      w: 300,
      h: 150,
      stroke: '#00A4A6',
      fill: '#F2F8FD',
      grIcon: 'group_security_group',
      parent: 'vpc',
    }),
    icon({ id: 'ngB', label: L('nodegroup'), resIcon: ICON.ec2, fill: C.compute, x: 120, y: 45, parent: 'azB' }),

    connect({ id: 'e0', from: 'igw', to: 'alb', label: 'HTTPS 443' }),

    // 연결점을 지정하지 않는다. connect() 가 마주보는 변을 고르고, 같은 변을
    // 쓰는 엣지를 n+1 등분해 나눠 붙인다. 여기서는 alb/cp 의 오른쪽 변과
    // ngA/ngB 의 왼쪽 변에 각각 2개씩 들어가므로 1/3, 2/3 지점을 쓴다.
    connect({ id: 'e1', from: 'alb', to: 'ngA', label: L('traffic') }),
    // 랭크를 바꿔 타는 두 엣지는 연결점만 나눠도 가운데 수직 구간이 겹친다.
    // 채널 x 를 각각 줘서 분리한다.
    connect({ id: 'e2', from: 'alb', to: 'ngB', channel: 500 }),
    connect({ id: 'e3', from: 'cp', to: 'ngA', label: L('manages'), dashed: true, channel: 565 }),
    connect({ id: 'e4', from: 'cp', to: 'ngB', dashed: true }),
  ];
  return mxfile('eks-overview', cells, { width: 1060, height: 540 });
}

function eksFailover() {
  const cells = [
    icon({ id: 'alb', label: L('alb'), resIcon: ICON.alb, fill: C.net, x: 40, y: 170 }),

    group({
      id: 'azA',
      label: `${L('az')} A — ${L('failed')}`,
      x: 330,
      y: 30,
      w: 300,
      h: 150,
      stroke: '#DD344C',
      fill: '#FDF0EE',
      grIcon: 'group_security_group',
    }),
    icon({ id: 'ngA', label: L('nodegroup'), resIcon: ICON.ec2, fill: '#F3B5A6', x: 120, y: 45, parent: 'azA' }),

    group({
      id: 'azB',
      label: `${L('az')} B`,
      x: 330,
      y: 240,
      w: 300,
      h: 150,
      stroke: '#7AA116',
      fill: '#F2F6E8',
      grIcon: 'group_security_group',
    }),
    icon({ id: 'ngB', label: L('nodegroup'), resIcon: ICON.ec2, fill: C.compute, x: 120, y: 45, parent: 'azB' }),

    connect({ id: 'e1', from: 'alb', to: 'ngA', label: L('healthcheckFail'), dashed: true, color: '#C7C7C7' }),
    connect({ id: 'e2', from: 'alb', to: 'ngB', label: L('allTraffic') }),
  ];
  return mxfile('eks-failover', cells, { width: 700, height: 430 });
}

// ------------------------------------------------------------------- vpc-3tier
function vpcTopology() {
  const cells = [
    icon({ id: 'igw', label: L('internetGateway'), resIcon: ICON.igw, fill: C.net, x: 40, y: 150 }),
    icon({ id: 's3', label: L('ext'), resIcon: ICON.bucket, fill: C.storage, x: 1000, y: 150 }),

    group({ id: 'vpc', label: 'VPC 10.0.0.0/16', x: 210, y: 40, w: 740, h: 420, stroke: C.net, grIcon: 'group_vpc2' }),

    group({
      id: 'pub',
      label: L('publicSubnet'),
      x: 40,
      y: 50,
      w: 660,
      h: 130,
      stroke: '#7AA116',
      fill: '#F2F6E8',
      grIcon: 'group_public_subnet',
      parent: 'vpc',
    }),
    icon({ id: 'alb', label: 'ALB', resIcon: ICON.alb, fill: C.net, x: 50, y: 35, parent: 'pub' }),
    icon({ id: 'nat', label: L('nat'), resIcon: ICON.nat, fill: C.net, x: 540, y: 35, parent: 'pub' }),

    group({
      id: 'priv',
      label: L('privateSubnet'),
      x: 40,
      y: 240,
      w: 300,
      h: 140,
      stroke: '#00A4A6',
      fill: '#F2F8FD',
      grIcon: 'group_private_subnet',
      parent: 'vpc',
    }),
    icon({ id: 'ecs', label: L('ecs'), resIcon: ICON.fargate, fill: C.compute, x: 110, y: 40, parent: 'priv' }),

    group({
      id: 'iso',
      label: L('isolatedSubnet'),
      x: 400,
      y: 240,
      w: 300,
      h: 140,
      stroke: '#C925D1',
      fill: '#FDF0FD',
      grIcon: 'group_private_subnet',
      parent: 'vpc',
    }),
    icon({ id: 'rds', label: L('rds'), resIcon: ICON.aurora, fill: C.db, x: 110, y: 40, parent: 'iso' }),

    connect({ id: 'e1', from: 'igw', to: 'alb', label: '443' }),
    connect({ id: 'e2', from: 'alb', to: 'ecs', label: '8080' }),
    connect({ id: 'e3', from: 'ecs', to: 'rds', label: '5432' }),
    // egress 만 경유점을 수동으로 준다. 자동 경로는 ECS 오른쪽으로 곧장
    // 나가 Isolated Subnet 박스를 관통한다.
    //
    // 전에는 ECS 바닥에서 나가 서브넷들 **아래**를 돌아 NAT 바닥으로
    // 들어갔다. NAT 는 위쪽에 있으므로 반대 방향으로 갔다가 꺾이는 것처럼
    // 보였다. 지금은 박스 사이 빈 통로만 쓴다 (절대 좌표):
    //   수직 x=521  (ECS 오른쪽 432 ~ Isolated 왼쪽 610 사이)
    //   수평 y=250  (Public 아래 220 ~ Private 위 280 사이)
    connect({
      id: 'e4',
      from: 'ecs',
      to: 'nat',
      label: L('egress'),
      dashed: true,
      // 0.5 로 두면 5432 선(자동 1/2)과 같은 지점에서 출발해 겹친다.
      // 위쪽으로 어긋나게 잡는다 (y = 320 + 0.2*72 = 334).
      exit: [1, 0.2],
      entry: [0.5, 1],
      points: [
        [521, 334],
        [521, 250],
        [826, 250],
      ],
    }),
    connect({ id: 'e5', from: 'nat', to: 's3', label: '443' }),
  ];
  return mxfile('vpc-topology', cells, { width: 1120, height: 500 });
}

function vpcTrafficFlow() {
  const cells = [
    icon({ id: 'user', label: L('user'), resIcon: ICON.user, fill: C.grey, x: 40, y: 150 }),
    icon({ id: 'alb', label: 'ALB', resIcon: ICON.alb, fill: C.net, x: 230, y: 150 }),
    icon({ id: 'app', label: 'ECS Task', resIcon: ICON.fargate, fill: C.compute, x: 430, y: 150 }),
    icon({ id: 'rds', label: 'Aurora', resIcon: ICON.aurora, fill: C.db, x: 660, y: 40 }),
    icon({ id: 'nat', label: L('nat'), resIcon: ICON.nat, fill: C.net, x: 660, y: 260 }),
    icon({ id: 'ecr', label: L('ext'), resIcon: ICON.ecr, fill: C.storage, x: 880, y: 260 }),

    connect({ id: 'e1', from: 'user', to: 'alb', label: '443' }),
    connect({ id: 'e2', from: 'alb', to: 'app', label: '8080' }),
    connect({ id: 'e3', from: 'app', to: 'rds', label: '5432' }),
    connect({ id: 'e4', from: 'app', to: 'nat', label: L('egress'), dashed: true }),
    connect({ id: 'e5', from: 'nat', to: 'ecr', label: '443' }),
  ];
  return mxfile('vpc-traffic-flow', cells, { width: 1010, height: 400 });
}

// ----------------------------------------------------------------- llm-gateway
function llmProviders() {
  const cells = [
    tile({ id: 'app', label: L('app'), short: '{ }', fill: C.grey, x: 40, y: 220 }),
    tile({ id: 'gw', label: L('gw'), short: 'GW', fill: C.green, x: 280, y: 220 }),

    group({
      id: 'prov',
      label: L('providers'),
      x: 540,
      y: 40,
      w: 420,
      // 470: 마지막 타일(y 370~426) 아래 라벨까지 들어가야 한다.
      // 440 이면 "OpenAI API" 라벨이 그룹 테두리를 넘는다.
      h: 470,
      stroke: C.net,
      fill: '#F7F3FF',
      grIcon: 'group_aws_cloud_alt',
    }),
    // Bedrock 과 Azure 는 아이콘 세트에 있으므로 실제 아이콘을 쓴다.
    // Anthropic / OpenAI 는 공식 아이콘 출처가 없어 색 타일로 둔다.
    icon({ id: 'bedrock', label: 'Amazon Bedrock', resIcon: ICON.bedrock, x: 168, y: 38, parent: 'prov' }),
    icon({ id: 'aoai', label: 'Azure OpenAI', resIcon: ICON.azure, x: 168, y: 148, parent: 'prov' }),
    tile({ id: 'anth', label: 'Anthropic API', short: 'A', fill: C.anthropic, x: 170, y: 260, parent: 'prov' }),
    tile({ id: 'oai', label: 'OpenAI API', short: 'O', fill: C.openai, x: 170, y: 370, parent: 'prov' }),

    connect({ id: 'e0', from: 'app', to: 'gw', label: L('openaiCompat') }),
    // 네 갈래가 gw 의 오른쪽 변을 공유하므로 1/5 .. 4/5 로 자동 분배된다.
    connect({ id: 'e1', from: 'gw', to: 'bedrock' }),
    connect({ id: 'e2', from: 'gw', to: 'aoai' }),
    connect({ id: 'e3', from: 'gw', to: 'anth' }),
    connect({ id: 'e4', from: 'gw', to: 'oai' }),
  ];
  return mxfile('llm-providers', cells, { width: 1020, height: 540 });
}

function llmFallback() {
  const cells = [
    tile({ id: 'gw', label: L('gw'), short: 'GW', fill: C.green, x: 40, y: 60 }),
    tile({ id: 'primary', label: L('primary'), short: 'A', fill: C.anthropic, x: 300, y: 60 }),
    icon({ id: 'secondary', label: L('secondary'), resIcon: ICON.azure, x: 558, y: 58 }),

    connect({ id: 'e1', from: 'gw', to: 'primary', label: L('tryFirst') }),
    connect({ id: 'e2', from: 'primary', to: 'secondary', label: L('onFailure'), dashed: true, color: '#879196' }),
  ];
  return mxfile('llm-fallback', cells, { width: 700, height: 220 });
}

/**
 * 문서별 정의.
 * localized: true 면 로케일별 SVG 3장, false 면 언어 중립 1장.
 */
export const DOCS = {
  'eks-multi-az': {
    localized: true,
    figures: [
      ['01-overview', eksOverview],
      ['02-failover', eksFailover],
    ],
  },
  'vpc-3tier': {
    localized: false,
    figures: [
      ['01-topology', vpcTopology],
      ['02-traffic-flow', vpcTrafficFlow],
    ],
  },
  'llm-gateway': {
    localized: true,
    figures: [
      ['01-providers', llmProviders],
      ['02-fallback', llmFallback],
    ],
  },
};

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

/** 글 본문용. 전부 로케일별로 굽는다. */
export const POST_FIGURES = [
  ['kube-proxy-flow', kubeProxyFlow],
  ['coredns-query', corednsQuery],
];
