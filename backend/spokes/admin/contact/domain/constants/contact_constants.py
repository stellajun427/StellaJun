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
