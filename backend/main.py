import base64
from datetime import date, datetime, time, timedelta
import hashlib
import os
from pathlib import Path
import secrets
from urllib.parse import urlencode
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from supabase import create_client

if __package__:
    from .spokes.agent.controller.agent_controller import router as agent_router
    from .facade.auth.controller.auth_controller import router as auth_router
    from .spokes.admin.controller.admin_controller import router as admin_router
    from .spokes.contact.controller.contact_controller import router as contact_router
    from .spokes.seoul.adapter.controller.cctv_controller import router as cctv_router
    from .spokes.seoul.adapter.controller.seoul_controller import router as seoul_router
    from .spokes.launcher.feature.controller.feature_controller import router as feature_router
    from .spokes.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
else:
    from backend.spokes.agent.controller.agent_controller import router as agent_router
    from backend.facade.auth.controller.auth_controller import router as auth_router
    from backend.spokes.admin.controller.admin_controller import router as admin_router
    from backend.spokes.contact.controller.contact_controller import router as contact_router
    from backend.spokes.seoul.adapter.controller.cctv_controller import router as cctv_router
    from backend.spokes.seoul.adapter.controller.seoul_controller import router as seoul_router
    from backend.spokes.launcher.feature.controller.feature_controller import router as feature_router
    from backend.spokes.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router

try:
    from supabase_auth.errors import AuthApiError
except ImportError:
    from gotrue.errors import AuthApiError


load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env")
print("ENV 경로:", Path(__file__).resolve().parent / ".env")
print("ENV 파일 존재:", (Path(__file__).resolve().parent / ".env").exists())
print("SUPABASE_URL 설정:", bool(os.getenv("SUPABASE_URL")))
print("SUPABASE_KEY 설정:", bool(
    os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY")
))

app = FastAPI()
app.include_router(feature_router)
app.include_router(titanic_router)
app.include_router(cctv_router)
app.include_router(seoul_router)
app.include_router(contact_router)
app.include_router(agent_router)
app.include_router(auth_router)
app.include_router(admin_router)
FRONTEND_ORIGINS = ["http://127.0.0.1:5173",
                    "http://localhost:5173",
                    "https://stellajun.com",
                    "https://www.stellajun.com"]
COOKIE = "naebiseo_access"
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class Credentials(BaseModel):
    email: str
    password: str


class Question(BaseModel):
    question: str


class LoginRequest(BaseModel):
    email: str
    password: str


def _create_supabase_client():
    supabase_url = (os.getenv("SUPABASE_URL") or "").strip()
    supabase_key = (
        os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or ""
    ).strip()
    if not supabase_url or not supabase_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase 환경변수(SUPABASE_URL, SUPABASE_KEY)가 설정되지 않았습니다.",
        )
    return create_client(supabase_url, supabase_key)


class SajuRequest(BaseModel):
    birth_date: date
    birth_time: time


SAJU_ELEMENTS = {
    "甲乙": ("목(木)", "전통 사주에서 목은 성장과 새로운 시작을 상징합니다."),
    "丙丁": ("화(火)", "전통 사주에서 화는 표현과 활력을 상징합니다."),
    "戊己": ("토(土)", "전통 사주에서 토는 안정과 조화를 상징합니다."),
    "庚辛": ("금(金)", "전통 사주에서 금은 결단과 질서를 상징합니다."),
    "壬癸": ("수(水)", "전통 사주에서 수는 유연함과 통찰을 상징합니다."),
}


@app.post("/saju")
def get_saju(data: SajuRequest):
    from lunar_python import Solar

    birth = data.birth_date
    clock = data.birth_time
    if clock.tzinfo is not None:
        raise HTTPException(status_code=422, detail="한국 현지 시각을 입력하세요.")

    # The library calculates solar terms in UTC+8. Keep the birth hour in KST.
    local = datetime.combine(birth, clock)
    calendar_time = local - timedelta(hours=1)
    calendar = Solar.fromYmdHms(
        calendar_time.year, calendar_time.month, calendar_time.day,
        calendar_time.hour, calendar_time.minute, calendar_time.second,
    ).getLunar().getEightChar()
    local_pillars = Solar.fromYmdHms(
        birth.year, birth.month, birth.day, clock.hour, clock.minute, clock.second,
    ).getLunar().getEightChar()
    day = local_pillars.getDay()
    element, interpretation = next(
        reading for stems, reading in SAJU_ELEMENTS.items() if day[0] in stems
    )
    return {
        "pillars": {
            "year": calendar.getYear(),
            "month": calendar.getMonth(),
            "day": day,
            "hour": local_pillars.getTime(),
        },
        "element": element,
        "interpretation": interpretation,
    }


@app.post("/login")
def login(data: LoginRequest):
    email = data.email.strip()
    password = data.password
    if not email or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이메일과 비밀번호를 입력하세요.",
        )

    # 프론트에서 넘어온 이메일 과 진입시간을 작성하는 로그
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] 로그인 요청 이메일: {email}", flush=True)

    supabase = _create_supabase_client()
    try:
        response = supabase.auth.sign_in_with_password(
            {
                "email": email,
                "password": password,
            }
        )
    except AuthApiError as e:
        print(
            f"[Supabase AuthApiError] status={getattr(e, 'status', None)} message={e}",
            flush=True,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="아이디 또는 비밀번호가 올바르지 않거나 승인되지 않은 계정입니다.",
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"[로그인 서버 오류] {type(e).__name__}: {e}", flush=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="로그인 확인 중 오류가 발생했습니다.",
        )

    if not response or not response.user or not response.session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="아이디 또는 비밀번호가 올바르지 않습니다.",
        )

    return {
        "ok": True,
        "user": {
            "id": response.user.id,
            "email": response.user.email,
        },
    }


GOOGLE_VERIFIER_COOKIE = "google_code_verifier"
GOOGLE_ORIGIN_COOKIE = "google_login_origin"


@app.get("/auth/google")
def google_login(request: Request, next_origin: str):
    """Start Supabase Google OAuth (PKCE) and redirect the browser to Google."""
    if next_origin not in FRONTEND_ORIGINS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="허용되지 않은 프론트엔드 주소입니다.")
    supabase_url = (os.getenv("SUPABASE_URL") or "").strip().rstrip("/")
    if not supabase_url:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase 환경변수(SUPABASE_URL)가 설정되지 않았습니다.",
        )

    code_verifier = secrets.token_urlsafe(64)
    code_challenge = base64.urlsafe_b64encode(
        hashlib.sha256(code_verifier.encode()).digest()
    ).decode().rstrip("=")
    query = urlencode({
        "provider": "google",
        "redirect_to": str(request.url_for("google_callback")),
        "code_challenge": code_challenge,
        "code_challenge_method": "s256",
    })

    response = RedirectResponse(f"{supabase_url}/auth/v1/authorize?{query}")
    is_secure = request.url.scheme == "https"
    for cookie_name, cookie_value in ((GOOGLE_VERIFIER_COOKIE, code_verifier), (GOOGLE_ORIGIN_COOKIE, next_origin)):
        response.set_cookie(
            cookie_name, cookie_value, max_age=600, httponly=True,
            samesite="lax", secure=is_secure, path="/auth/google",
        )
    return response


@app.get("/auth/google/callback", name="google_callback")
def google_callback(request: Request, code: str | None = None):
    """Exchange the Supabase auth code for a session and return to the frontend."""
    origin = request.cookies.get(GOOGLE_ORIGIN_COOKIE)
    if origin not in FRONTEND_ORIGINS:
        origin = FRONTEND_ORIGINS[0]
    code_verifier = request.cookies.get(GOOGLE_VERIFIER_COOKIE)

    session = None
    if code and code_verifier:
        try:
            auth_response = _create_supabase_client().auth.exchange_code_for_session(
                {"auth_code": code, "code_verifier": code_verifier}
            )
            session = auth_response.session
        except Exception as e:
            print(f"[Google 로그인 실패] {type(e).__name__}: {e}", flush=True)

    response = RedirectResponse(f"{origin}/login?google={'success' if session else 'failed'}")
    response.delete_cookie(GOOGLE_VERIFIER_COOKIE, path="/auth/google")
    response.delete_cookie(GOOGLE_ORIGIN_COOKIE, path="/auth/google")
    if session:
        response.set_cookie(
            COOKIE, session.access_token, max_age=session.expires_in, httponly=True,
            samesite="lax", secure=request.url.scheme == "https", path="/",
        )
    return response


@app.get("/auth/google/me")
def google_me(request: Request):
    """Return the user of the Google login session stored in the cookie."""
    access_token = request.cookies.get(COOKIE)
    if not access_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google 로그인 정보가 없습니다.")
    try:
        user_response = _create_supabase_client().auth.get_user(access_token)
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Google 사용자 확인 실패] {type(e).__name__}: {e}", flush=True)
        user_response = None
    if not user_response or not user_response.user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google 로그인을 확인하지 못했습니다.")
    return {
        "ok": True,
        "user": {
            "id": user_response.user.id,
            "email": user_response.user.email,
        },
    }


@app.post("/chat")
def chat(data: Question):
    return {"answer": "해당 정보가 없습니다."}
