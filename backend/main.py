from datetime import date, datetime, time, timedelta
import os
from pathlib import Path
import re

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client

if __package__:
    from .titanic.controller.titanic_controller import router as titanic_router
else:
    from titanic.controller.titanic_controller import router as titanic_router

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
app.include_router(titanic_router)
FRONTEND_ORIGINS = ["http://127.0.0.1:5173", "http://localhost:5173", "https://stellajun.com", "https://www.stellajun.com"]
COOKIE = "naebiseo_access"
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

CAPITALS = {
    "한국": "서울",
    "대한민국": "서울",
    "미국": "워싱턴 D.C.",
    "일본": "도쿄",
    "중국": "베이징",
}

PLANETS = {
    "수성": "1번째",
    "금성": "2번째",
    "지구": "3번째",
    "화성": "4번째",
    "목성": "5번째",
    "토성": "6번째",
    "천왕성": "7번째",
    "해왕성": "8번째",
}

CURRENCIES = {
    "한국": "원",
    "미국": "달러",
    "일본": "엔",
    "중국": "위안",
    "영국": "파운드",
}

# 수도와 화폐 질문에 공통으로 쓰는 질문 끝맺음
QUESTION_END = (
    r"(?:\s*[는은가])?\s*"
    r"(?:어딘가|어디(?:야|예요|인가|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭔가|뭐(?:야|예요|죠|인가요)?|무엇(?:인가|인가요|입니까)?|알려\s*줘)?"
    r"\s*[?!.]*"
)

CAPITAL_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국)(?:\s*의)?\s*수도" + QUESTION_END
)

PLANET_QUESTION = re.compile(
    r"(수성|금성|지구|화성|목성|토성|천왕성|해왕성)(?:\s*[는은])?\s*"
    r"(?:몇\s*번째(?:\s*행성)?(?:\s*(?:야|예요|인가|인가요|입니까))?|"
    r"어디(?:야|예요|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭐(?:야|예요|죠)?|알려\s*줘)?\s*[?!.]*"
)

CURRENCY_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국|영국)(?:\s*의)?\s*(?:화폐\s*단위|화폐|통화)"
    + QUESTION_END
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


@app.post("/chat")
def chat(data: Question):
    question = data.question.strip()

    match = CAPITAL_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        return {"answer": f"{CAPITALS[country]}입니다."}

    match = PLANET_QUESTION.fullmatch(question)
    if match:
        planet = match.group(1)
        return {"answer": f"태양에서 {PLANETS[planet]} 행성입니다."}

    match = CURRENCY_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        if country == "대한민국":
            country = "한국"
        return {"answer": f"{CURRENCIES[country]}입니다."}

    return {"answer": "해당 정보가 없습니다."}
