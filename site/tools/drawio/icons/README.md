# icons/

draw.io 다이어그램에 `shape=image` 로 박는 아이콘.

## 왜 draw.io 내장 스텐실을 쓰지 않는가

draw.io 32.8.0 에 들어있는 AWS 스텐실은 `mxgraph.aws4`(2019 세대)까지다
(`aws` / `aws2` / `aws3` / `aws4` 만 존재하고 `aws24` / `aws25` 는 없다).
그 세대는 **평면 배경 + 검은 선**이라 요즘 AWS 문서의 아이콘과 다르다.

여기 둔 파일은 AWS 공식 아키텍처 아이콘(2023 세대)이다.
출처는 `mingrammer/diagrams` 패키지가 번들한 에셋이고, 아래 표에 원본
경로를 적어 뒀다. 교체하려면 같은 파일명으로 덮어쓰면 되고 코드는 고치지
않아도 된다.

## 그라데이션 타일과 선화가 섞여 있는 이유

AWS 아이콘 체계 자체가 그렇다. 섞인 게 정상이다.

| 분류 | 모양 | 예 |
| --- | --- | --- |
| 서비스(Service) | 컬러 그라데이션 타일 | ELB, EKS, EC2, Fargate, Aurora, S3, ECR, Bedrock |
| 리소스(Resource) | 보라색 선화 | NAT Gateway, Internet Gateway, VPC Router, ENI |
| 일반(General) | 검은 선화 | User, Client, Mobile client |

그래서 ALB 는 선화인 `elb-application-load-balancer.png` 가 아니라
서비스 타일인 `elastic-load-balancing.png` 를 쓴다.

## 파일 목록

| 파일 | 원본 |
| --- | --- |
| `alb.png` | `aws/network/elastic-load-balancing.png` |
| `nat.png` | `aws/network/nat-gateway.png` |
| `igw.png` | `aws/general/internet-gateway.png` |
| `eks.png` | `aws/compute/elastic-kubernetes-service.png` |
| `ec2.png` | `aws/compute/ec2.png` |
| `fargate.png` | `aws/compute/fargate.png` |
| `ecr.png` | `aws/compute/ec2-container-registry.png` |
| `aurora.png` | `aws/database/aurora.png` |
| `s3.png` | `aws/storage/simple-storage-service-s3.png` |
| `bedrock.png` | `aws/ml/bedrock.png` |
| `azure.png` | `azure/ml/cognitive-services.png` |
| `user.png` | `onprem/client/user.png` |

Anthropic / OpenAI 는 공식 아이콘 출처가 없어 색 타일(`tile()`)로 둔다.
