import type { Locale } from '../i18n/ui';

export type I18n = Partial<Record<Locale, string>>;

/**
 * 경력. About 의 두 뷰(타임라인 / 간단)가 같은 데이터를 쓴다.
 *
 * 페이지에서 분리한 이유는 한 벌의 사실을 두 군데서 쓰기 때문이다. 뷰마다
 * 내용을 따로 적으면 한쪽만 고쳐져서 어긋난다.
 *
 * `org` 는 번역하지 않는다. 회사 이름은 고유명사이고 로케일마다 다른 표기를
 * 쓰면 같은 회사인지 알아보기 어려워진다. 한국어 표기가 따로 통용되는
 * 경우(한화비전)만 예외로 둔다.
 *
 * `to` 를 비우면 재직 중으로 보고 "현재" 를 쓴다. 종료일을 하드코딩하지
 * 않으므로 재직 기간이 저절로 틀리지 않는다.
 */
export type Job = {
  org: I18n;
  role: I18n;
  where: I18n;
  from: string;
  /** 비우면 재직 중 */
  to?: string;
  /** 타임라인 뷰의 핵심 작업. 묶음 제목 + 항목들 */
  work: { heading: I18n; items: I18n[] }[];
  /**
   * 설명 박스 반대편 칸에 들어가는 그림.
   *
   * 한 장이면 그대로, 두 장이면 서로 엇갈려 겹쳐 놓는다. 세 장 이상은
   * 받지 않는다 — 칸이 300px 안쪽이라 더 넣으면 아무것도 안 보인다.
   *
   * `/diagrams/site/*.svg` 는 로케일별로 굽히므로 `{locale}` 자리표시자를
   * 쓴다. 사진은 로케일이 없으니 경로를 그대로 적는다.
   */
  images?: { src: string; alt: I18n }[];
};

export const CAREER: Job[] = [
  {
    org: { ko: 'Amazon Web Services', en: 'Amazon Web Services', ja: 'Amazon Web Services' },
    role: {
      ko: 'Cloud Support Engineer (Deployment)',
      en: 'Cloud Support Engineer (Deployment)',
      ja: 'Cloud Support Engineer (Deployment)',
    },
    where: { ko: '서울', en: 'Seoul', ja: 'ソウル' },
    from: '2023.12',
    images: [
      {
        src: '/images/about/aws-office.jpg',
        alt: {
          ko: 'AWS 로고가 걸린 사무실 벽 앞에 선 모습',
          en: 'Standing in the office in front of the AWS logo wall',
          ja: 'AWS ロゴのあるオフィスの壁の前',
        },
      },
      {
        src: '/images/about/aws-amazon-sign.jpg',
        alt: {
          ko: 'amazon 사인 앞에서',
          en: 'In front of the amazon sign',
          ja: 'amazon のサインの前で',
        },
      },
    ],
    work: [
      {
        heading: { ko: '기술 지원 — EKS SME · Q Developer SME', en: 'Support — EKS SME, Q Developer SME', ja: '技術支援 — EKS SME・Q Developer SME' },
        items: [
          {
            ko: 'EKS · ECS · CodeDeploy 고심각도 케이스. 커널 로그 · eBPF 맵 · 패킷 캡처와 오픈소스 코드까지 내려가 설계 동작과 제품 결함을 구분하고, 재현으로 가설을 검증합니다. 제품 결함 규명이 코드 레벨 수정으로 이어진 사례가 있습니다.',
            en: 'High-severity cases across EKS, ECS and CodeDeploy. I go down to kernel logs, eBPF maps, packet captures and the open-source code to separate designed behaviour from product defects, and verify by reproducing. One defect I identified led to a code-level fix.',
            ja: 'EKS・ECS・CodeDeploy の高重要度ケース。カーネルログ・eBPF マップ・パケットキャプチャと OSS のコードまで下りて設計動作と製品欠陥を切り分け、再現で仮説を検証します。製品欠陥の特定がコードレベルの修正に至った事例があります。',
          },
          {
            ko: 'Kiro · Q Developer · DevOps Agent 의 엔터프라이즈 도입 이슈 — SAML/SCIM 연동, 권한 라이프사이클, 외부 ITSM 연동.',
            en: 'Enterprise adoption issues for Kiro, Q Developer and DevOps Agent — SAML/SCIM integration, entitlement lifecycle, external ITSM integration.',
            ja: 'Kiro・Q Developer・DevOps Agent のエンタープライズ導入課題 — SAML/SCIM 連携、権限ライフサイクル、外部 ITSM 連携。',
          },
        ],
      },
      {
        heading: { ko: '집필 · 발표', en: 'Writing and speaking', ja: '執筆・発表' },
        items: [
          {
            ko: 'AWS DevOps Blog(영문) 주저자 — Kubernetes Operator 와 DevOps Agent 로 EKS 장애 증적을 사라지기 전에 모읍니다. 샘플 코드는 오픈소스입니다. 그 외 AWS Korea Tech Blog 공동 집필과 re:Post 아티클.',
            en: 'Lead author on the AWS DevOps Blog — a Kubernetes Operator and DevOps Agent that capture EKS incident evidence before it disappears, with the sample code open-sourced. Also co-authored on the AWS Korea Tech Blog, plus re:Post articles.',
            ja: 'AWS DevOps Blog（英語）の主著者 — Kubernetes Operator と DevOps Agent で EKS 障害の証跡を消える前に収集。サンプルコードはオープンソース。ほかに AWS Korea Tech Blog の共同執筆と re:Post 記事。',
          },
          {
            ko: 'Modern GenAI & Agentic Platform Day(2026-11) 메인 세션, AgentOps 세션, Agentic AI 핸즈온 워크샵, AWSKRUG Karpenter Deep Dive.',
            en: 'Main session at Modern GenAI & Agentic Platform Day (2026-11), an AgentOps session, an Agentic AI hands-on workshop, and AWSKRUG Karpenter Deep Dive.',
            ja: 'Modern GenAI & Agentic Platform Day（2026-11）メインセッション、AgentOps セッション、Agentic AI ハンズオンワークショップ、AWSKRUG Karpenter Deep Dive。',
          },
        ],
      },
    ],
  },
  {
    org: { ko: '한화비전', en: 'Hanwha Vision', ja: 'Hanwha Vision' },
    role: { ko: 'DevOps Engineer', en: 'DevOps Engineer', ja: 'DevOps Engineer' },
    where: { ko: '판교', en: 'Pangyo', ja: '板橋' },
    from: '2022.06',
    images: [
      {
        src: '/images/about/hanwha-office.jpg',
        alt: {
          ko: '판교 한화 사옥 외관',
          en: 'The Hanwha campus in Pangyo',
          ja: '板橋のハンファ社屋',
        },
      },
      {
        src: '/images/about/hanwha-expo.jpg',
        alt: {
          ko: '전시회의 한화비전 부스',
          en: 'The Hanwha Vision booth at a trade show',
          ja: '展示会のハンファビジョンブース',
        },
      },
    ],
    to: '2023.11',
    work: [
      {
        heading: { ko: '사업부 DevOps 플랫폼', en: 'Division-wide DevOps platform', ja: '事業部 DevOps プラットフォーム' },
        items: [
          {
            ko: '사업부 전체가 쓰는 GitHub Organization 구축 · 운영 — Actions CI/CD, 환경별 배포, Branch Rules · 레포 템플릿 일괄 적용, Self-hosted Runner.',
            en: 'Built and ran the GitHub Organization the whole division used — Actions CI/CD, per-stage deploys, branch rules and repository templates applied across the org, self-hosted runners.',
            ja: '事業部全体が使う GitHub Organization の構築・運用 — Actions CI/CD、環境別デプロイ、Branch Rules・リポジトリテンプレートの一括適用、Self-hosted Runner。',
          },
          {
            ko: 'AWS Control Tower 멀티 계정에서 DevOps 중앙 계정 운영 — Argo CD 와 레지스트리를 Assume Role · IRSA 로 공유하고, 중앙 Argo CD 가 각 계정의 EKS 에 배포.',
            en: 'Ran the central DevOps account in an AWS Control Tower multi-account setup — Argo CD and the registry shared via assume-role and IRSA, with the central Argo CD deploying into each account’s EKS.',
            ja: 'AWS Control Tower マルチアカウントで DevOps 中央アカウントを運用 — Argo CD とレジストリを Assume Role・IRSA で共有し、中央 Argo CD が各アカウントの EKS にデプロイ。',
          },
          {
            ko: 'Terraform 을 MonoRepo 로 재구성하고 재사용 모듈 · Plan/Apply 파이프라인 구축. Kubernetes CI/CD 는 커버리지 게이트와 Playwright E2E 를 거쳐 Dev → QA → Prod 로 승격되도록 구성.',
            en: 'Restructured Terraform into a monorepo with reusable modules and a plan/apply pipeline. Kubernetes CI/CD promoted Dev → QA → Prod through coverage gates and Playwright E2E.',
            ja: 'Terraform を MonoRepo に再編し、再利用モジュールと Plan/Apply パイプラインを構築。Kubernetes CI/CD はカバレッジゲートと Playwright E2E を経て Dev → QA → Prod へ昇格する構成。',
          },
        ],
      },
    ],
  },
  {
    org: { ko: 'Kuberix', en: 'Kuberix', ja: 'Kuberix' },
    role: { ko: 'DevOps Engineer', en: 'DevOps Engineer', ja: 'DevOps Engineer' },
    where: { ko: '서울 강남', en: 'Gangnam, Seoul', ja: 'ソウル江南' },
    from: '2021.11',
    to: '2022.05',
    images: [
      {
        src: '/images/about/kuberix-kyoto.jpg',
        alt: {
          ko: '교토 九条烏丸 교차로의 표지판과 신호등',
          en: 'Street sign and traffic lights at the Kujokarasuma crossing in Kyoto',
          ja: '京都・九条烏丸交差点の標識と信号',
        },
      },
    ],
    work: [
      {
        heading: { ko: '주요 작업', en: 'Main work', ja: '主な作業' },
        items: [
          {
            ko: 'Spring Boot 웹 애플리케이션을 Kubernetes 로 마이그레이션.',
            en: 'Migrated Spring Boot web applications onto Kubernetes.',
            ja: 'Spring Boot の Web アプリケーションを Kubernetes へ移行。',
          },
          {
            ko: '보험사 클라우드 전환 사업에서 Consul 기반 MSA 환경 구축, API Gateway · Cognito 인증 API 개발.',
            en: 'Built a Consul-based microservice environment and developed API Gateway and Cognito authentication APIs for an insurer’s cloud migration.',
            ja: '保険会社のクラウド移行案件で Consul ベースの MSA 環境を構築、API Gateway・Cognito 認証 API を開発。',
          },
        ],
      },
    ],
  },
  {
    org: { ko: '株式会社デジタルプラス', en: '株式会社デジタルプラス', ja: '株式会社デジタルプラス' },
    role: { ko: 'Developer', en: 'Developer', ja: 'Developer' },
    where: { ko: '도쿄', en: 'Tokyo', ja: '東京' },
    from: '2020.01',
    images: [
      {
        src: '/images/about/realworld-letter.jpg',
        alt: {
          ko: '입사 辞令(발령장)을 들고 있는 모습',
          en: 'Holding the 辞令, the letter of appointment',
          ja: '入社の辞令を手にしているところ',
        },
      },
    ],
    to: '2021.10',
    work: [
      {
        heading: { ko: '주요 작업', en: 'Main work', ja: '主な作業' },
        items: [
          {
            ko: 'PayPal · BitFlyer 등 외부 결제 · 거래 API 연동, 고객 구매 화면과 사내 관리 화면 개발.',
            en: 'Integrated external payment and trading APIs such as PayPal and BitFlyer, and built the customer purchase and internal admin screens.',
            ja: 'PayPal・BitFlyer などの外部決済・取引 API 連携、顧客購入画面と社内管理画面の開発。',
          },
          {
            ko: '교환 집계를 스케줄링으로 자동화해 비용 · 시간을 40% 이상 절감, GitLab CI 배포 자동화와 캐싱 도입.',
            en: 'Automated exchange aggregation on a schedule, cutting cost and runtime by over 40%, and introduced GitLab CI deploy automation and caching.',
            ja: '交換集計をスケジューリングで自動化しコスト・時間を 40% 以上削減、GitLab CI のデプロイ自動化とキャッシュを導入。',
          },
        ],
      },
    ],
  },
];
