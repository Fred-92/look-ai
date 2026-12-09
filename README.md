# LOOK aɪ (룩아이)

국내 실제 판매 상품과 내 옷으로 날씨, 취향, 일정, 예산에 맞는 코디를 구성하는 웹서비스입니다.

## 주요 기능

- 위치와 날짜에 따른 날씨 조회 (Open-Meteo)
- 국내 판매처의 공개 상품 정보 수집, 옵션 정리 및 중복 모델 묶음
- 성별, 카테고리, 색상, 사이즈, 스타일, TPO, 예산 필터
- OpenAI를 통한 코디 추천과 고정한 옷에 맞춘 조합 추천
- 내 옷 사진 등록과 모델 및 상품 사진을 참조한 AI 착장 생성
- 이전 코디 복원, 관심 상품, 저장 코디, 파일 백업
- ChatGPT 계정 기반 클라우드 자동 저장 (Sites 배포 환경)

코디 추천은 상품명과 등록 정보 등을 사용합니다. 사진의 디테일을 자동 분석하는 추천은 아직 구현하지 않았습니다. AI 착장은 실제 상품의 원단이나 핏과 다를 수 있습니다.

## 기술 구성

| 구분 | 사용 기술 |
| --- | --- |
| 화면 | HTML, CSS, JavaScript |
| 빌드 | esbuild |
| 서버 | Cloudflare Workers |
| 배포 | ChatGPT Sites |
| 계정 저장 | Cloudflare R2 |
| 위치 | 브라우저 Geolocation API, OpenStreetMap Nominatim |
| 날씨 | Open-Meteo API |
| AI | OpenAI Responses API, Images API |

## 로컬 실행

Node.js가 설치된 환경에서 실행합니다.

```sh
npm ci
npm run build
node serve.mjs
```

브라우저에서 http://127.0.0.1:8765 를 엽니다. API 키 없이도 화면과 규칙 조합 등을 확인할 수 있으며, 실시간 AI 요청에는 서버 환경 변수가 필요합니다.

## 환경 변수와 계정 저장

`.env.example`에는 변수 이름만 기록되어 있습니다. 로컬 실행은 프로세스 환경 변수를 사용하며 `.env`를 자동으로 읽지 않습니다. 키는 서버에서만 사용하고 Git에 커밋하지 마세요.

- `OPENAI_API_KEY`: 실시간 코디 추천과 착장 생성
- `OPENAI_STYLIST_MODEL`, `OPENAI_IMAGE_MODEL`: 선택적 모델 지정
- `KMA_API_KEY`: 선택적 기상청 연결. 현재 기본 날씨는 Open-Meteo

계정 자동 저장은 Sites가 제공하는 로그인 정보와 `BUCKET` R2 바인딩을 사용합니다. 일반 로컬 실행에서는 기기 저장을 사용합니다. 초기 계정 저장 한도는 사진을 포함한 스냅샷 20 MiB입니다.

이 저장소는 기존 배포용 저장소와 분리한 현재 소스 사본입니다. 기존 Site 식별자와 배포 설정, 개인 업로드 사진 및 사용자 데이터, 비밀 환경 변수는 포함하지 않았습니다. 별도 Sites 배포 시 해당 프로젝트에 맞는 설정과 비밀 환경 변수를 연결해야 합니다.

## 검증

```sh
npm run check
node check-recommend.mjs
node check-filters.mjs
node check-outfit-layout.mjs
node check-outfit-history.mjs
node check-account.mjs
```

추가 구현 설명과 검증 기록은 [개발 기록](docs/development-notes.md)을 참고하세요. 상품의 가격과 재고는 조회 시점에 따라 달라지며, 구매는 판매처에서 진행합니다.
