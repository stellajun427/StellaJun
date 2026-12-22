class ContactException(ValueError):
    """첨부파일 규칙(개수·확장자·크기)을 어겼다."""


class ContactConfigError(Exception):
    """메일 설정이 backend/.env에 없다."""


class AdminConfigError(Exception):
    """관리자 확인 설정이 backend/.env에 없다."""
