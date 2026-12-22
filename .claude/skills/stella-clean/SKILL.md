---
name: stella-clean
description: StellaJun 백엔드 도메인을 헥사고날 + 클린 아키텍처 + DDD 구조(adapter/inbound·outbound, use_cases/ports·interactors·dtos, domain/entities·vos·services·strategies)로 만들거나, 기존 도메인(seoul, titanic 등)을 이 구조로 옮기고 의존성 규칙을 검사할 때 사용한다.
argument-hint: "<도메인 폴더 경로> (예: backend/spokes/abc)"
---

# stella-clean

seoul·titanic에서 정리한 구조를 기준으로 한다. 세 아키텍처는 역할을 나눠 맡는다.

- **헥사고날**: 바깥과 만나는 곳을 `adapter/inbound`(들어오는 쪽: API, 에이전트)와 `adapter/outbound`(나가는 쪽: DB, 파일, 외부 API)로 나누고, 둘 다 **포트**를 거쳐서만 안쪽과 통신한다.
- **클린 아키텍처**: 의존성은 바깥 → 안쪽 한 방향이다. `adapter → use_cases → domain`. 안쪽은 바깥을 모른다.
- **DDD**: `domain`에 업무 규칙을 모은다. 엔티티, 값 객체, 도메인 서비스·전략, 도메인 예외로 나눈다.

## 1. 폴더 구조

```text
<domain>/
├── adapter/
│   ├── inbound/
│   │   ├── api/v1/
│   │   │   ├── router/       FastAPI 라우터. HTTP ↔ 유스케이스 연결만 한다
│   │   │   ├── schema/       요청 본문·쿼리 모델(Pydantic). 입력 형식 검증
│   │   │   ├── presenter/    유스케이스 결과 → 화면용 응답 변환 (output port 구현)
│   │   │   └── view_model/   presenter가 만드는 응답 모양
│   │   └── agent/            에이전트·챗봇 진입점 (controller, presenter, intent)
│   └── outbound/
│       ├── repository/       Supabase 등 저장소 (repository port 구현)
│       ├── gateway/          외부 API·파일 (Google Maps, CSV, 지도 렌더링 등)
│       ├── orm/              테이블 모델
│       └── mapper/           orm·외부 데이터 ↔ 도메인 엔티티 변환
├── use_cases/
│   ├── ports/
│   │   ├── input/            *_use_case.py: 유스케이스 인터페이스 (ABC)
│   │   └── output/           *_repository_port.py, *_gateway_port.py, *_output_port.py (ABC)
│   ├── interactors/          *_interactor.py: input port 구현. 도메인을 조합해 흐름을 진행
│   └── dtos/                 유스케이스 입출력 데이터 (여러 클래스를 한 파일에 묶어도 된다)
├── domain/
│   ├── entities/             고유 식별자가 있는 대상 (구, 승객)
│   ├── vos/                  값 객체: 규칙을 가진 불변 값 (나이, 비율, 좌표)
│   ├── services/             여러 엔티티에 걸친 도메인 계산
│   ├── strategies/           교체 가능한 알고리즘 (배분 전략, 학습 전략)
│   ├── events/               도메인 이벤트
│   ├── exceptions/           도메인 예외
│   └── constants/            도메인 상수
├── data/                     원본·가공 데이터 파일
└── tests/{unit,integration}
```

## 2. 의존성 규칙

| 레이어 | import 해도 되는 것 | 금지 |
|---|---|---|
| `domain` | 표준 라이브러리, pydantic, `domain` 안 | `use_cases`, `adapter`, fastapi, supabase, 파일·네트워크 I/O |
| `use_cases` | `domain`, `use_cases` 안 | `adapter`, fastapi, supabase, googlemaps, folium, csv 등 I/O |
| `adapter` | 모든 안쪽 레이어, 프레임워크 | 다른 도메인의 adapter 직접 호출 |

- I/O가 필요하면 `use_cases/ports/output`에 추상 포트를 두고 `adapter/outbound`에서 구현한다. interactor는 생성자로 포트를 받는다.
- router는 interactor를 **input port 타입**으로 받아 쓴다. 예: `seoul_use_case: SeoulUseCase = SeoulInteractor()`.
- 도메인 안 import는 상대 경로(`from ...domain.entities...`)로 쓰고, 도메인 폴더 밖을 가리키지 않는다.

## 3. 어디에 둘까 (seoul·titanic 기준)

| 코드 | 위치 | 예 |
|---|---|---|
| URL과 HTTP 상태 코드 | `adapter/inbound/api/v1/router` | `seoul_router.py` |
| 요청 본문·쿼리 제약 | `adapter/inbound/api/v1/schema` | `TitanicPredictionRequest`, `MapColumn` |
| 유스케이스 메서드 목록 | `use_cases/ports/input` | `SeoulUseCase.simulate_allocation` |
| 흐름 진행(조회 → 계산 → 결과) | `use_cases/interactors` | `SeoulInteractor` |
| 결과 데이터 모양 | `use_cases/dtos` | `AllocationResult`, `PredictResultDto` |
| CSV·엑셀 읽기, Supabase 조회 | `adapter/outbound/repository` 또는 `gateway` | 지금은 interactor 안에 있음 (이전 대상) |
| Google Maps, folium 지도 | `adapter/outbound/gateway` | 지금은 interactor 안에 있음 (이전 대상) |
| 업무 계산·규칙 | `domain/services`, `strategies` | 배분 전략, 학습 전략 |
| 요청 객체 단계별 조립 | `domain/services` (팩토리·빌더) | `AllocationBuilder` (지금 `domain/builder`) |
| 검증 체인 | `domain/services` (정책) | 예산·제약·공정성 핸들러 (지금 `domain/handler`) |
| 규칙 있는 작은 값 | `domain/vos` | `GuVo`, `AgeVo` |
| 업무 오류 | `domain/exceptions` | `AllocationError` (지금 `handler` 안) |

## 4. 명명 규칙

`.claude/rules/naming_convention.md`를 따른다.

- 파일은 snake_case, 클래스는 파일명을 PascalCase로 바꾼 이름이다. 대소문자는 구분하지 않으므로 `KNNStrategy`도 `knn_strategy.py`와 맞는 것으로 본다.
- 접미사: `_router`, `_schema`, `_presenter`, `_view_model`, `_repository`, `_gateway`, `_mapper`, `_orm`, `_use_case`, `_repository_port`, `_gateway_port`, `_output_port`, `_interactor`, `_dto`, `_entity`, `_vo`, `_service`, `_strategy`, `_exception`
- `dtos/`, `schema/` 파일은 관련 클래스를 여러 개 묶을 수 있다.
- 새 파일은 템플릿(클래스 + `pass`만 있는 `__init__`)까지만 만들고, 그 이상은 승인 후 작성한다.
- scaffold는 router·agent controller를 포함한 **모든** 템플릿 파일에 클래스를 만든다(`abc_router.py` → `class AbcRouter`). FastAPI `router` 객체는 구현할 때 승인을 받고 추가한다.

## 5. 도구

저장소 루트에서 실행한다.

```bash
# 뼈대 만들기: 없는 폴더·__init__.py·계층별 템플릿만 만들고 기존 파일은 건드리지 않는다
python .claude/skills/stella-clean/scripts/scaffold.py --target backend/spokes/abc

# 규칙 검사: 파일을 고치지 않고 결과만 출력한다 (ERROR가 있으면 종료 코드 1)
python .claude/skills/stella-clean/scripts/check_layers.py --target <도메인 폴더>
```

- `--target`이 경로(`backend/spokes/abc`)이고 아직 없으면 새로 만든다. 상위 폴더(`backend/spokes`)는 이미 있어야 한다.
- 마지막 폴더 이름이 도메인 이름 `{name}`이 된다(snake_case만 허용).
- 1장의 **모든 폴더**(대상 폴더, `data`, `tests` 포함)에 빈 `__init__.py`를 만든다.
- 폴더마다 템플릿 파일 하나를 만든다(`ports/output`은 3개, `tests`·`data`는 없음). 모두 파일명을 PascalCase로 바꾼 클래스와 `pass`만 있는 `__init__`이다.
  - `abc_dto.py` → `class AbcDto`
  - `supabase_abc_repository.py` → `class SupabaseAbcRepository`
- `scaffold.py`의 `LAYOUT`, `TEMPLATE_FILES`가 만들 구조를 정한다. 구조를 바꾸려면 이 두 값을 고친다.
- `check_layers.py`가 보고하는 것:
  - ERROR: 레이어 방향 위반, 없는 모듈이나 도메인 밖을 가리키는 상대 import
  - WARN: domain·use_cases 안의 프레임워크·I/O 라이브러리, 파일명과 클래스명 불일치

## 6. 작업 순서

1. **새 도메인:** `scaffold.py`로 뼈대를 만든다. 결과(`CREATED`, `SKIPPED`)를 보고한다.
2. **기존 도메인 이전:**
   1. 먼저 `check_layers.py`로 현황을 본다.
   2. 3장 표대로 옮길 파일 목록을 사용자에게 보여 주고 승인을 받는다.
   3. 옮긴 뒤 import를 고치고, `backend/main.py` 라우터 등록 경로도 고친다.
3. **검증:**
   - `check_layers.py`에서 ERROR가 0인지 확인한다.
   - 도메인 테스트(pytest)를 실행한다.
   - router를 TestClient로 호출해 응답이 이전과 같은지 확인한다.
   - 실행하지 못한 검증은 사유와 함께 보고한다.
4. 파일 삭제·이동, 커밋·푸시는 사용자 승인 후에만 한다.
