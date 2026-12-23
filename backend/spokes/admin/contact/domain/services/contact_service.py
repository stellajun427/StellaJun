from pathlib import Path

from ..constants.contact_constants import ContactConstants
from ..entities.contact_entity import ContactEntity
from ..exceptions.contact_exception import ContactException


class ContactService:
    """첨부파일 규칙 검사와 문의 메일 제목·본문 작성."""

    @staticmethod
    def check_files(files: list[tuple[str, bytes]]) -> None:
        if len(files) > ContactConstants.MAX_FILES:
            raise ContactException(f"첨부파일은 최대 {ContactConstants.MAX_FILES}개까지 보낼 수 있습니다.")
        for name, data in files:
            if Path(name).suffix.lower() not in ContactConstants.ALLOWED_EXTENSIONS:
                raise ContactException(f"{name}: 이미지 또는 PDF/TXT/DOC/HWP 파일만 첨부할 수 있습니다.")
            if len(data) > ContactConstants.MAX_FILE_BYTES:
                raise ContactException(f"{name}: 파일 하나는 10MB를 넘을 수 없습니다.")

    @staticmethod
    def subject(message: ContactEntity) -> str:
        return f"[StellaJun] {message.reply_to} 님의 메일"

    @staticmethod
    def text(message: ContactEntity) -> str:
        return f"회신 주소: {message.reply_to}\n\n{message.content}"
