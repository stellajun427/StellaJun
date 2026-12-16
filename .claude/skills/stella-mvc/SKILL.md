---
name: stella-mvc
description: StellaJun 백엔드에 새 도메인의 MVC 템플릿(data, model, controller, service 폴더와 기본 파일)을 만들고 FastAPI 라우터를 등록할 때 사용한다.
argument-hint: "<도메인 경로> (예: cctv, launcher/login)"
---

# stella-mvc

`backend/` 아래에 도메인 하나의 MVC 템플릿을 만든다. 인자로 받은 경로(`$ARGUMENTS`)를 `backend/` 기준 도메인 경로로 쓰고, 경로의 마지막 이름을 `{name}`으로 쓴다. 인자가 없으면 도메인 경로를 묻는다.

## 1. 폴더와 파일

이 스킬 폴더의 `templates/`를 도메인 폴더에 그대로 복사한다. 템플릿은 만들 폴더 구조와 같다.

```text
templates/                                →  backend/<도메인 경로>/
├── data/.gitkeep                         →  data/.gitkeep
├── model/__init__.py                     →  model/__init__.py
├── model/{name}_model.py.tmpl            →  model/{name}_model.py
├── service/__init__.py                   →  service/__init__.py
├── service/{name}_service.py.tmpl        →  service/{name}_service.py
└── controller/{name}_controller.py.tmpl  →  controller/{name}_controller.py
```

- 파일 이름과 내용의 `{name}`은 도메인 이름으로, `{Name}`은 그 파스칼 표기(`cctv` → `Cctv`, `seoul_cctv` → `SeoulCctv`)로 바꾸고, `.tmpl` 확장자는 뗀다.
- 이미 있는 파일은 덮어쓰지 않고 없는 것만 만든다.
- 템플릿 내용을 바꾸려면 `templates/`의 파일을 고친다. 이 문서에 코드를 따로 적지 않는다.

## 2. 규칙

- 도메인 안의 import는 상대 경로(`from ..service...`)를 쓴다. 서버를 `backend/`에서 실행해도, 저장소 루트에서 패키지로 불러도 동작해야 한다.
- 변수명·함수명·URL 경로는 스네이크 표기를 쓴다.
- 데이터 파일 경로는 `data/` 기준으로 계산하고 절대 경로를 코드에 넣지 않는다.
- Supabase 연동이 필요하면 service에서 처리하고, 원시 응답을 그대로 반환하지 않는다(AGENTS.md 1장).
- 요청받지 않은 엔드포인트, 추상 클래스, 설정 파일은 만들지 않는다.

## 3. 라우터 등록

`backend/main.py`의 두 import 분기에 모두 추가하고 `app.include_router(...)`를 붙인다.

```python
if __package__:
    from .<도메인.경로>.controller.{name}_controller import router as {name}_router
else:
    from <도메인.경로>.controller.{name}_controller import router as {name}_router

app.include_router({name}_router)
```

## 4. 검증

1. `backend/`에서 `python -c "import main"`, 저장소 루트에서 `python -c "import backend.main"`이 모두 오류 없이 끝나는지 확인한다.
2. 백엔드 서버가 떠 있으면(`run-backend` 스킬 참고) `GET /{name}`이 200을 돌려주는지 확인하고, Swagger 링크(http://127.0.0.1:8080/docs)를 안내한다.
3. 만든 파일과 `main.py` 변경 내역을 보고한다.
