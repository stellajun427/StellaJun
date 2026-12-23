import re


class ContactConstants:
    """문의 메일·관리자 메일함 규칙."""

    EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    MAX_FILES = 3
    MAX_FILE_BYTES = 10 * 1024 * 1024
    ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp"}
    PAGE_SIZE = 20
    MAX_EMAILS = 1000  # Resend는 100개씩 준다. 이만큼 모으면 멈춘다
    NO_SUBJECT = "(제목 없음)"
    INVITE_DAYS = 7
    INVITE_PATH = "/invite"
    INVITE_SUBJECT = "[StellaJun] 비밀번호를 등록해 주세요"
    # 초대 링크는 관리자가 버튼을 누른 화면의 주소(Origin)로 만든다. 목록에 없으면 기본 주소를 쓴다.
    FRONTEND_ORIGINS = ("http://127.0.0.1:5173", "http://localhost:5173", "https://stellajun.com", "https://www.stellajun.com")
    DEFAULT_ORIGIN = "https://stellajun.com"
    PASSWORD_MIN = 6
    PASSWORD_MAX_BYTES = 72  # bcrypt가 읽는 최대 길이
