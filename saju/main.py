from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

if __package__:
    from .controller.saju_controller import router
else:
    from controller.saju_controller import router


app = FastAPI(title="Saju API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://stellajun.com",
        "https://www.stellajun.com",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)
app.include_router(router)


@app.get("/")
def health() -> dict[str, str]:
    return {"status": "ok"}
