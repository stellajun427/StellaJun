---
name: run-backend
description: StellaJun의 FastAPI 백엔드를 로컬에서 실행하거나 실행 상태를 확인할 때 사용한다.
disable-model-invocation: true
---

1. http://127.0.0.1:8080/docs가 응답하면 실행 중인 서버를 사용한다.
2. 서버가 꺼져 있으면 `backend/`에서 Conda의 `venv` 환경으로
   `python -m uvicorn main:app --host 127.0.0.1 --port 8080 --reload`를 실행한다.
   서버는 계속 떠 있어야 하므로 셸 도구의 백그라운드 실행(`run_in_background`)으로 띄운다.
3. `/docs`가 응답하는지 확인하고 Swagger 링크를 안내한다.
