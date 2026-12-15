# AGENTS.md

이 문서는 `naebiseo` 프로젝트에서 작업하는 코딩 에이전트가 반드시 따라야 할 아키텍처 불변 규칙과 카파시(Andrej Karpathy) 코딩 원칙 기반 하네스를 정의합니다.

---

## 1. 아키텍처 불변 규칙: 프론트 ↔ 백엔드 ↔ 슈파베이스 단방향 게이트웨이

프론트엔드의 데이터 요청은 FastAPI를 거칩니다. Supabase가 필요한 기능은 반드시 아래 경로를 따릅니다.

```text
[Frontend (Next.js App Router)]
   │  1) 사용자 입력 전송 (HTTP POST/GET)
   ▼
[Backend (FastAPI: backend/main.py)]
   │  2) 입력 검증 및 Supabase 요청
   ▼
[Supabase (Auth / DB)]
   │  3) 승인 결과 / 데이터 반환
   ▼
[Backend (FastAPI: backend/main.py)]
   │  4) 결과 검증 및 응답 가공
   ▼
[Frontend (Next.js App Router)]
```

### 프론트엔드 (`frontend/`) 규칙
1. **Supabase 직접 연동 금지**: 프론트엔드에서 `@supabase/supabase-js`를 설치·임포트하거나 Supabase REST/Auth API를 직접 호출하지 않는다.
2. **시크릿/접속정보 노출 금지**: `SUPABASE_URL`, `SUPABASE_KEY` 등 Supabase 접속 정보는 `frontend/` 코드나 `NEXT_PUBLIC_*` 환경변수에 두지 않는다.
3. **백엔드 단일 의존**: 모든 입력 데이터는 백엔드 API로 전송하고, 화면에는 백엔드 응답 결과만 출력한다. 백엔드가 실패 응답을 반환하면 임의로 성공 처리하지 않는다.

### 백엔드 (`backend/`) 규칙
1. **유일한 Supabase 게이트웨이**: Supabase와의 모든 통신(인증, 조회, 저장, 수정, 삭제)은 백엔드(`backend/main.py`)를 통해서만 수행한다.
2. **입력 검증 후 전달**: 프론트엔드에서 받은 데이터는 Pydantic 모델 등으로 검증한 뒤 Supabase로 전달한다.
3. **엄격한 승인/실패 처리**: Supabase에서 승인·검증에 실패하거나 필수 환경변수가 누락된 경우 반드시 명확한 HTTP 에러(4xx/5xx)를 반환해 프론트엔드가 실패로 처리하도록 한다.
4. **응답 통제**: Supabase에서 받은 원시 데이터를 그대로 노출하지 말고 필요한 필드만 선별·가공해 프론트엔드로 반환한다.
5. Fastapi에서 변수명은 스네이크바를 사용할것

---

## 2. 카파시 코딩 에이전트 4대 원칙 (Karpathy Harness)

### ① 코딩 전 사고 (Think Before Coding)
- **가정 금지**: 모호한 요구사항을 임의로 해석해 구현하지 않는다. 불명확한 지점(예: 테이블명, 인증 방식, 에러 처리 기준)이 있으면 구현 전에 질문해 확정한다.
- **트레이드오프 명시**: 더 단순한 대안이 있거나 아키텍처 규칙과 충돌할 여지가 있으면 먼저 밝힌다.

### ② 단순성 우선 (Simplicity First)
- **최소 구현**: 현재 요청을 해결하는 데 필요한 최소한의 코드만 작성한다.
- **과잉 설계 금지**: 요청받지 않은 추상화 계층, 일회성 유틸리티, 추측성 기능이나 불필요한 설정 파일을 만들지 않는다.

### ③ 외과적 수정 (Surgical Changes)
- **최소 범위 변경**: 요청과 직접 관련된 파일과 줄만 수정한다.
- **부수 효과 금지**: 작업과 무관한 기존 코드의 포맷, 주석, 정상 동작하는 로직을 임의로 리팩터링하거나 삭제하지 않는다.

### ④ 목표 지향 실행 및 검증 (Goal-Driven Execution)
- **검증 기준 먼저 정의**: 수정 전에 "무엇이 동작하면 완료인지" 확인 기준을 세운다.
- **결과 확인**: 구현 후 프론트 → 백엔드 → 슈파베이스 → 백엔드 → 프론트 흐름이 끊기지 않는지, 타입/문법/실행 오류가 없는지 확인하고, 실제로 검증하지 못한 항목은 사실대로 보고한다.

---

## 3. 작업 완료 전 하네스 체크리스트

작업을 마치기 전에 아래 항목을 순서대로 확인한다.

- [ ] `frontend/`에 Supabase 직접 호출 코드나 `SUPABASE_*` 환경변수가 없는가?
- [ ] 프론트엔드 입력이 FastAPI 엔드포인트를 거치고, Supabase가 필요한 요청은 백엔드에서만 전달되는가?
- [ ] Supabase의 결과·승인 여부가 `backend/main.py`를 거쳐 프론트엔드로 반환되고 화면에 반영되는가?
- [ ] 조건 불일치/오류 상황에서 백엔드와 프론트엔드 모두 실패로 처리되는가?
- [ ] 요청 범위를 벗어난 불필요한 변경이나 과도한 추상화가 포함되지 않았는가?

## 4. 컨트롤러 테스트 절차

컨트롤러를 테스트할 때는 대상 엔드포인트의 응답을 검증한 뒤, 실행 중인 FastAPI 서버의 Swagger UI(`/docs`)를 브라우저에서 열고 테스트한 엔드포인트와 Swagger 링크를 결과에 함께 안내한다. 서버가 꺼져 있으면 로컬에서 실행한 뒤 Swagger UI를 연다.

## 5. 표준 기술 스택

- Framework: Next.js App Router
- Language: TypeScript
- UI / CSS: shadcn/ui / Tailwind CSS
- Global State: Zustand
- Icon: Lucide React
- Backend: FastAPI
- Database / Auth: Supabase
- Package Manager: npm
- Linter: ESLint

## 6. 기존 코드 리팩터링

- 기존 React/Vite 프론트엔드를 Next.js App Router로 전환하고 표준 스택과 일치하지 않는 코드를 리팩터링한다.
- 기존 UI는 shadcn/ui와 Tailwind CSS로 전환하고 클라이언트 전역 상태는 Zustand로 통합한다.
- 역할이 중복되는 라이브러리는 표준 라이브러리로 대체한 뒤 제거한다.
- 기존 서비스 기능과 비즈니스 로직, FastAPI를 통한 Supabase 단일 게이트웨이 구조를 유지한다.
- 이 리팩터링은 외과적 수정 원칙의 승인된 예외이며 전환에 필요한 범위만 변경한다.

## 7. 의존성 통제

- 표준 기술 스택을 임의로 변경하지 않고 기존 표준 라이브러리와 컴포넌트를 우선 재사용한다.
- 표준 스택 전환에 필요한 의존성 설치 및 제거와 shadcn/ui 공식 필수 의존성 설치는 허용한다.
- 그 외 신규 라이브러리 설치 및 버전 변경은 사용자 승인 없이 필요에 따라 진행하고, 의존성 파일(`requirements.txt`, `package.json`)에 반영한 뒤 결과 보고에 설치 내역을 알린다.
- MUI, Ant Design, Chakra UI, Bootstrap, Redux, Jotai, Recoil, MobX, styled-components 등 표준 기술과 역할이 중복되는 라이브러리의 설치 및 사용을 금지한다.

## 8. 코드 품질 통제

- TypeScript strict 모드를 강제하고 명시적 `any`와 타입 검사 우회를 금지한다.
- ESLint 오류 0건, 경고 0건을 강제한다.
- `eslint-disable`, `@ts-ignore`, `@ts-nocheck` 사용을 금지한다.
- 미사용 변수와 import를 제거하고 React Hooks 규칙을 엄격하게 준수한다.
- ESLint 검사 대상에서 소스 파일을 임의로 제외하지 않는다.
- 오류 해결을 위해 검사 규칙을 완화하거나 비활성화하지 않는다.
- 하네스 및 품질 검증 설정은 사용자 승인 없이 변경하지 않는다.

## 9. Next.js 개발 규칙

- Server Component를 우선 사용하고 필요한 경우에만 Client Component를 사용한다.
- 지역 상태는 React 기본 기능으로 관리하고 클라이언트 전역 상태는 Zustand로 관리한다.
- 모든 업무 데이터 및 인증 요청은 FastAPI를 경유한다.
- Next.js 내부에 FastAPI의 비즈니스 로직을 중복 구현하지 않는다.

## 10. 작업 완료 검증

- [ ] 금지 라이브러리 검사 및 신규 의존성의 의존성 파일 반영 확인
- [ ] ESLint 오류 0건, 경고 0건 검사
- [ ] TypeScript 타입 검사
- [ ] 프로덕션 빌드 검사
- [ ] 기존 기능 및 API 연동 회귀 검사

모든 검증을 통과해야 작업 완료로 판단한다. 검증하지 못한 항목은 사유와 함께 보고한다. 검증 통과를 위해 코드를 수정하며 통과를 목적으로 설정을 변경하지 않는다.