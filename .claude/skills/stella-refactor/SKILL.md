---
name: stella-refactor
description: StellaJun 백엔드의 기존 도메인(MVC의 controller·model·service 구조나 일부만 정리된 폴더)을 stella-clean의 헥사고날 + 클린 + DDD 구조로 옮길 때 사용한다. 기존 코드를 읽고 이전 계획을 세운 뒤, 동작을 그대로 유지하면서 계층별로 옮기고 검증한다.
argument-hint: "<기존 도메인 폴더> (예: backend/spokes/agent)"
---

# stella-refactor

기존 도메인 폴더를 **동작은 그대로 두고 구조만** stella-clean 형태로 바꾼다.
- 목표 구조, 의존성 규칙, 명명 규칙은 `.claude/skills/stella-clean/SKILL.md`를 따른다.
- 인자가 없으면 대상 폴더를 묻는다.

## 도구

저장소 루트에서 실행한다. 아래 스크립트는 모두 파일을 고치지 않는다(scaffold 제외).

| 단계 | 명령 |
|---|---|
| 이전 계획 | `python .claude/skills/stella-refactor/scripts/plan_refactor.py --target <폴더>` |
| 규칙 검사 | `python .claude/skills/stella-clean/scripts/check_layers.py --target <폴더>` |
| 뼈대 생성 | `python .claude/skills/stella-clean/scripts/scaffold.py --target <폴더>` (기존 파일 보존) |

`plan_refactor.py`는 아래 내용을 출력한다. 추천은 휴리스틱이므로 코드를 직접 읽고 확정한다.
- 정리 안 된 파일마다 클래스·함수·I/O 라이브러리
- 각 파일이 옮겨 갈 위치와 이유. 추천 위치가 여러 개면 그 파일을 나눠야 한다는 뜻이다
- 도메인 밖에서 이 도메인을 import하는 파일

## 작업 순서

### 1. 현황 파악 (읽기만)
1. `plan_refactor.py`와 `check_layers.py`를 실행한다.
2. 대상 파일을 **전부 읽는다.** 추천과 실제 역할이 다르면 실제 역할을 따른다.
3. 다음을 확인한다.
   - 단독 실행 앱인지(자체 `main.py`, `requirements.txt`)
   - 비밀 파일(`.env`)이 Git 무시 목록에 있는지. 값은 열지 않는다.
   - 데이터 파일 경로

### 2. 기준선 기록
옮기기 전에 router를 `TestClient`로 호출해 응답을 저장한다. 정상 입력, 422가 나는 입력, 경계값을 섞는다.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient
from <기존 controller 모듈> import router

app = FastAPI(); app.include_router(router); client = TestClient(app)
cases = [("POST", "/x", {...}), ("GET", "/x/1", None)]
baseline = [(m, p, b, *(lambda r: (r.status_code, r.json()))(client.request(m, p, json=b))) for m, p, b in cases]
# baseline을 scratchpad의 JSON 파일로 저장한다
```

응답이 HTML이나 파일이면 상태 코드, content-type, 길이를 기록한다.

### 3. 계획 확정 (승인)
- "기존 파일 → 새 위치 (클래스 이름)" 표를 사용자에게 보여 준다.
- 파일을 나누는 경우(I/O와 계산이 섞인 service 등)는 무엇을 어디로 나누는지 적는다.
- 옛 파일 삭제는 이 단계에서 승인받지 않는다. 검증이 끝난 뒤 따로 묻는다.

### 4. 뼈대 생성
`scaffold.py`를 실행한다. 이미 있는 파일은 보존된다.

### 5. 계층별 이전 (안쪽부터)
아래 순서로 옮긴다. 템플릿 클래스에 내용을 채운다.

| 순서 | 대상 | 규칙 |
|---|---|---|
| 1 | `domain/constants`, `vos`, `entities`, `exceptions` | I/O·프레임워크 없이. 계산 결과는 entity, 규칙 있는 작은 값은 frozen VO |
| 2 | `domain/services`, `strategies` | 순수 계산만 옮긴다. HTTP 오류 대신 도메인 예외를 던진다 |
| 3 | `use_cases/dtos` | 응답 JSON 모양을 **그대로** 재현한다 (필드 이름·중첩·None 처리) |
| 4 | `use_cases/ports/input`, `ports/output` | ABC + `@abstractmethod`. I/O마다 output port를 둔다 |
| 5 | `use_cases/interactors` | input port를 구현한다. 도메인과 output port를 조합하고 DTO를 돌려준다 |
| 6 | `adapter/outbound/gateway`, `repository` | 파일·외부 API·Supabase 코드. output port를 구현한다 |
| 7 | `adapter/inbound/api/v1/schema`, `router` | 요청 모델은 schema로 옮긴다. router는 `x_use_case: XUseCase = XInteractor()`로 받아 쓰고, 도메인 예외를 HTTP 상태 코드로 바꾼다 |

옮길 때 자주 놓치는 것:
- **경로 깊이:** 파일을 옮기면 `Path(__file__).parents[n]`의 n과 `.env` 경로가 바뀐다. 새 위치에서 다시 계산한다.
- **상대 import:** 점 개수를 다시 계산한다. router(`adapter/inbound/api/v1/router`)에서 도메인 루트까지는 점 6개다.
- **절대 import:** `backend.spokes...` 경로에 옛 폴더 이름이나 오타가 남지 않게 한다.
- **스크립트:** `if __name__ == "__main__"`가 있는 파일은 옮긴 뒤 `python -m 패키지.모듈`로 실행해야 한다.
- **DTO 변환:** 기존에 router에서 하던 dict → 모델 변환은 interactor로 옮긴다. pandas 계산용 dict는 비공개 메서드로 남긴다.

### 6. 바깥 import 고치기
- `plan_refactor.py`가 출력한 "Imports to update" 파일을 고친다. 보통 `backend/main.py`, 도메인 테스트, 단독 앱의 `main.py`다.
- 관계없는 다른 줄은 건드리지 않는다.

### 7. 검증
1. `check_layers.py`에서 ERROR가 0인지 확인한다.
2. 2단계 기준선과 새 router의 응답이 **모두 같은지** 비교한다.
3. 도메인 pytest를 실행한다.
4. 옛 모듈이 import되지 않는지 확인한다. 예: `sys.modules`에 옛 `.controller`, `.service`, `.model` 모듈이 없어야 한다.
5. 단독 앱이면 실행 방식대로 import해 본다.
6. 서버가 떠 있으면 재시작한다. Windows의 `--reload`는 새 라우트를 놓칠 수 있다.
7. `backend/main.py`가 다른 이유로 실행되지 않으면, router만 따로 띄워 검증했다고 사실대로 보고한다.

### 8. 마무리
- 결과를 보고한다: 옮긴 위치 표, 기준선 비교 결과(예: 7/7 동일), 남은 WARN, 확인하지 못한 것.
- 옛 파일과 폴더는 지우지 않는다. 목록을 보여 주고 삭제할지 묻는다.
- 커밋·푸시는 요청이 있을 때만 한다.

## 원칙
- **동작 보존이 최우선이다.** 응답 모양, 상태 코드, 오류 문구를 바꾸지 않는다. 고칠 버그를 발견하면 따로 보고한다. 단, 깨진 데이터 경로처럼 이전 때문에 생긴 문제는 고친다.
- 명명 규칙(`.claude/rules/naming_convention.md`)을 따른다. 기존 클래스 이름을 바꾸면 보고에 적는다.
- 요청 범위 밖의 도메인과 `main.py`의 다른 줄은 고치지 않는다.
