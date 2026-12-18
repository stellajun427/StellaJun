---
paths:
  - "backend/**/*.py"
---

# 파일·클래스 명명 규칙 (Naming Convention)

## 1. 새 Python 파일의 기본 템플릿
- 파일명은 snake_case로 작성하고, 파일 안에 파일명을 PascalCase로 바꾼 클래스 하나를 만든다.
  - `allocation_builder.py` → `class AllocationBuilder`
  - `integer_programming_strategy.py` → `class IntegerProgrammingStrategy`
- 클래스에는 기본으로 `__init__`만 두고 본문은 `pass`로 작성한다.

```python
class AllocationBuilder:
    def __init__(self):
        pass
```

- 파일을 만들면 생성과 동시에 위 템플릿을 작성한다.

## 2. 적용 제외
- `*_controller.py`: FastAPI 라우터 파일이므로 클래스를 만들지 않는다.
- `__init__.py`: 패키지 표시용 파일이므로 템플릿을 작성하지 않는다.

## 3. 추가 코딩은 승인 후 진행
- 템플릿 이외의 코드(메서드, 속성, import, 로직)는 사용자가 승인한 경우에만 작성한다.
- 파일 생성을 요청받으면 템플릿까지만 작성하고, 이어서 구현할 내용은 사용자에게 확인한 뒤 진행한다.

## 4. 작업 질문은 권장안으로 진행
- 작업 방식을 고르는 질문에 권장(Recommended) 선택지가 있으면 사용자에게 묻지 않고 권장 선택지를 승인(yes)한 것으로 처리해 진행한다.
- 권장안으로 진행한 경우 어떤 질문에 어떤 선택지를 골랐는지 결과 보고에 함께 알린다.
- 다음은 예외로 하며 반드시 사용자에게 묻는다.
  - 3번의 템플릿 이외 추가 코딩 승인
  - 삭제, 커밋·푸시·배포, 외부 서비스 설정 변경, 비밀 정보 처리처럼 되돌리기 어렵거나 외부에 영향을 주는 작업
