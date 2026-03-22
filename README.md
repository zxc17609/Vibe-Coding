# CacheBoard - 팀 캐시 보드

팀원들이 토픽을 만들고 텍스트, 파일, 링크, 코드를 실시간으로 공유하는 협업 도구입니다.

## 기술 스택

- **클라이언트**: Electron + React + TypeScript + Tailwind CSS
- **서버**: Node.js + Express + TypeScript + Prisma
- **데이터베이스**: PostgreSQL
- **실시간 통신**: WebSocket (ws)
- **컨테이너**: Docker + Docker Compose

## 사전 요구사항

- Node.js 20+
- Docker & Docker Compose
- npm

## 설치 및 실행

### 1. 데이터베이스 & 서버 실행 (Docker)

```bash
docker-compose up -d
```

PostgreSQL과 서버가 함께 실행됩니다.

### 2. 서버 로컬 개발 실행

```bash
cd server
npm install
npm run db:push   # DB 스키마 동기화
npm run dev       # 개발 서버 시작 (포트 4000)
```

### 3. 클라이언트 실행

```bash
cd client
npm install
npm run dev       # Electron 앱 시작
```

## 주요 기능

- **토픽 관리**: 색상별 토픽 생성 및 삭제
- **아이템 공유**:
  - 텍스트 (일반 메모)
  - 코드 (모노스페이스 폰트로 표시)
  - 링크 (클릭 가능한 URL)
  - 파일 (업로드 및 다운로드, 최대 100MB)
- **실시간 동기화**: WebSocket을 통해 팀원간 즉시 반영
- **글로벌 단축키**: `Cmd+Shift+V` (macOS) / `Ctrl+Shift+V` (Windows/Linux)
- **시스템 트레이**: 백그라운드 상주, 트레이 아이콘으로 토글

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| GET | /api/topics | 전체 토픽 목록 |
| POST | /api/topics | 토픽 생성 |
| DELETE | /api/topics/:id | 토픽 삭제 |
| POST | /api/items/text | 텍스트/코드/링크 추가 |
| POST | /api/items/file | 파일 업로드 |
| DELETE | /api/items/:id | 아이템 삭제 |

## 환경 변수

### 서버 (`server/.env`)

```
DATABASE_URL=postgresql://admin:admin1234@localhost:5432/cacheboard
PORT=4000
UPLOAD_DIR=./uploads
```

## 프로젝트 구조

```
바이브코딩/
├── server/          # Express + Prisma 백엔드
├── client/          # Electron + React 프론트엔드
└── docker-compose.yml
```
