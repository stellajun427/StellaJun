import base64
from datetime import date, datetime, time, timedelta
import hashlib
import os
from pathlib import Path
import secrets
import sys
import threading
import types
from time import monotonic
from urllib.parse import urlencode
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from supabase import create_client

if not __package__:
    _backend_dir = Path(__file__).resolve().parent
    if _backend_dir.name == "backend":
        # `uvicorn main:app`처럼 backend/ 안에서 실행하면 저장소 루트를 경로에 넣어 backend 패키지로 불러온다.
        sys.path.insert(0, str(_backend_dir.parent))
    elif "backend" not in sys.modules:
        # Vercel처럼 backend/ 폴더 자체가 배포 루트(/var/task)가 되면 상위에 backend 폴더가 없다.
        # 이 폴더를 backend 패키지로 등록해 `backend.spokes...` import가 그대로 동작하게 한다.
        _backend_package = types.ModuleType("backend")
        _backend_package.__path__ = [str(_backend_dir)]
        sys.modules["backend"] = _backend_package

from backend.spokes.agent.adapter.inbound.api.v1.router.agent_router import router as agent_router  # noqa: E402
from backend.shared.auth.adapter.inbound.api.v1.router.auth_router import router as auth_router  # noqa: E402
from backend.spokes.admin.controller.admin_controller import router as admin_router  # noqa: E402
from backend.spokes.admin.contact.adapter.inbound.api.v1.router.contact_router import invite_use_case, router as contact_router  # noqa: E402
from backend.spokes.admin.contact.domain.exceptions.contact_exception import AdminConfigError  # noqa: E402
from backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router  # noqa: E402
from backend.spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router  # noqa: E402
from backend.spokes.launcher.feature.adapter.inbound.api.v1.router.feature_router import router as feature_router  # noqa: E402
from backend.spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router  # noqa: E402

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


def _user_info(user) -> dict:
    """프론트에 필요한 사용자 필드만 고른다. 팀은 본인이 바꿀 수 없는 app_metadata에서 읽는다."""
    user_metadata = user.user_metadata or {}
    app_metadata = user.app_metadata or {}
    return {
        "id": user.id,
        "email": user.email,
        "name": user_metadata.get("name"),
        "team": app_metadata.get("team"),
        "topic": user_metadata.get("topic"),
        "is_admin": _google_allowed(user.email),
    }


def _password_hash_login(email: str, password: str) -> dict | None:
    """Supabase Auth 계정이 아니면 초대 링크로 등록한 비밀번호(public.users.password_hash)로 확인한다.

    이 로그인은 Supabase 세션이 없으므로 관리자 쿠키를 주지 않고 관리자 기능도 열지 않는다.
    """
    try:
        member = invite_use_case.verify_password(email, password)
    except AdminConfigError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    except Exception as e:
        print(f"[비밀번호(password_hash) 확인 오류] {type(e).__name__}: {e}", flush=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="로그인 확인 중 오류가 발생했습니다.",
        )
    if member is None:
        return None
    return {"id": str(member.id), "email": member.email, "name": member.name, "team": member.team, "topic": None, "is_admin": False}


@app.post("/login")
def login(data: LoginRequest, request: Request, response: Response):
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
        auth_response = supabase.auth.sign_in_with_password(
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
        member = _password_hash_login(email, password)
        if member is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="아이디 또는 비밀번호가 올바르지 않거나 승인되지 않은 계정입니다.",
            )
        return {"ok": True, "user": member, "presence_token": _presence_start(member)}
    except HTTPException:
        raise
    except Exception as e:
        print(f"[로그인 서버 오류] {type(e).__name__}: {e}", flush=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="로그인 확인 중 오류가 발생했습니다.",
        )

    if not auth_response or not auth_response.user or not auth_response.session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="아이디 또는 비밀번호가 올바르지 않습니다.",
        )

    user_info = _user_info(auth_response.user)
    if user_info["is_admin"]:
        # 관리자는 메일 관리처럼 서버가 쿠키로 본인을 확인하는 기능을 쓰므로, Google 로그인과 같은 세션 쿠키를 준다.
        session = auth_response.session
        response.set_cookie(
            COOKIE, session.access_token, max_age=session.expires_in, httponly=True,
            samesite="lax", secure=request.url.scheme == "https", path="/",
        )
    return {"ok": True, "user": user_info, "presence_token": _presence_start(user_info)}


@app.post("/auth/logout")
def logout(response: Response):
    """로그인 세션 쿠키를 지운다 (Google·비밀번호 로그인 공통)."""
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


class ChangePasswordRequest(BaseModel):
    email: str
    current_password: str
    new_password: str = Field(min_length=6, max_length=72)


@app.post("/auth/change-password")
def change_password(data: ChangePasswordRequest):
    """현재 비밀번호로 본인 확인을 한 뒤 Supabase Auth의 비밀번호를 새 값으로 바꾼다."""
    email = data.email.strip()
    if not email or not data.current_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="이메일과 현재 비밀번호를 입력하세요.")
    if data.new_password == data.current_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="새 비밀번호가 현재 비밀번호와 같습니다.")

    supabase = _create_supabase_client()
    try:
        response = supabase.auth.sign_in_with_password({"email": email, "password": data.current_password})
    except AuthApiError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="현재 비밀번호가 올바르지 않습니다.")
    if not response or not response.session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="현재 비밀번호가 올바르지 않습니다.")

    try:
        # 비밀번호를 바꾸면 계정 생성 때 붙인 '비밀번호 변경 필요' 표시도 지운다.
        supabase.auth.update_user({"password": data.new_password, "data": {"must_change_password": False}})
    except AuthApiError as e:
        print(f"[비밀번호 변경 실패] status={getattr(e, 'status', None)} message={e}", flush=True)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="새 비밀번호로 바꿀 수 없습니다. 더 길거나 다른 비밀번호를 사용해 주세요.")
    except Exception as e:
        print(f"[비밀번호 변경 서버 오류] {type(e).__name__}: {e}", flush=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="비밀번호 변경 중 오류가 발생했습니다.")
    finally:
        try:
            supabase.auth.sign_out()
        except Exception:
            pass

    return {"ok": True}


# 접속 현황: 로그인하면 백엔드가 접속 토큰을 발급하고, 프론트가 주기적으로 신호(heartbeat)를 보냅니다.
# 신호가 PRESENCE_TTL초 동안 없으면 미접속으로 봅니다. 서버 메모리에만 두므로 서버를 재시작하면 비워집니다.
PRESENCE_TTL = 60
WORKSHOP_TEAM = "4팀"
_presence: dict[str, dict] = {}
_presence_lock = threading.Lock()


class PresenceRequest(BaseModel):
    token: str


def _presence_start(user_info: dict) -> str:
    token = secrets.token_urlsafe(24)
    with _presence_lock:
        _presence[token] = {"name": user_info.get("name"), "team": user_info.get("team"), "seen": monotonic()}
    return token


@app.post("/presence/heartbeat")
def presence_heartbeat(data: PresenceRequest):
    with _presence_lock:
        entry = _presence.get(data.token)
        if entry is None or monotonic() - entry["seen"] > PRESENCE_TTL:
            _presence.pop(data.token, None)
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="접속 정보가 없습니다. 다시 로그인해 주세요.")
        entry["seen"] = monotonic()
    return {"ok": True}


@app.post("/presence/leave")
def presence_leave(data: PresenceRequest):
    with _presence_lock:
        _presence.pop(data.token, None)
    return {"ok": True}


@app.get("/presence/workshop")
def presence_workshop():
    """작업장 팀원 중 지금 접속한 사람의 이름만 돌려준다."""
    now = monotonic()
    with _presence_lock:
        for token in [token for token, entry in _presence.items() if now - entry["seen"] > PRESENCE_TTL]:
            del _presence[token]
        online = sorted({entry["name"] for entry in _presence.values() if entry["team"] == WORKSHOP_TEAM and entry["name"]})
    return {"online": online}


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


def _google_allowed(email: str | None) -> bool:
    """Google 로그인은 ADMIN_EMAILS(쉼표 구분)에 있는 계정만 허용한다. 비어 있으면 아무도 허용하지 않는다."""
    allowed = {item.strip().lower() for item in os.getenv("ADMIN_EMAILS", "").split(",") if item.strip()}
    return bool(email) and email.strip().lower() in allowed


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

    result = "success" if session else "failed"
    if session and not _google_allowed(session.user.email if session.user else None):
        print("[Google 로그인 거부] 허용되지 않은 계정", flush=True)
        session = None
        result = "denied"

    response = RedirectResponse(f"{origin}/login?google={result}")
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
    if not _google_allowed(user_response.user.email):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Google 로그인이 허용되지 않은 계정입니다.")
    return {"ok": True, "user": _user_info(user_response.user)}


@app.post("/chat")
def chat(data: Question):
    return {"answer": "해당 정보가 없습니다."}
