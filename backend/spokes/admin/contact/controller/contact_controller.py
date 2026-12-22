from fastapi import APIRouter, Depends, Form, HTTPException, Query, Request, UploadFile, status
from pydantic import ValidationError
from resend.exceptions import ResendError

from ..model.contact_model import ComposedMail, ContactInfo, ContactMessage, ContactResult, MailDetail, MailPage, MailSendResult
from ..service.admin_service import AdminConfigError, AdminService
from ..service.contact_service import ContactConfigError, ContactService
from ..service.mail_admin_service import MailAdminService

router = APIRouter(prefix="/contact", tags=["contact"])
SESSION_COOKIE = "naebiseo_access"  # set by the Google login in main.py


def require_admin(request: Request) -> str:
    try:
        email = AdminService().get_admin_email(request.cookies.get(SESSION_COOKIE))
    except AdminConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error
    except PermissionError as error:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(error)) from error
    if not email:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "관리자 계정으로 Google 로그인해 주세요.")
    return email


def mail_admin() -> MailAdminService:
    try:
        return MailAdminService()
    except ContactConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error


def resend_failure(error: ResendError) -> HTTPException:
    if "restricted" in str(error).lower():
        return HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Resend API 키가 발송 전용입니다. Full access 키로 바꿔 주세요.")
    return HTTPException(status.HTTP_502_BAD_GATEWAY, "Resend에서 메일 정보를 가져오지 못했습니다.")


@router.get("")
def get_contact() -> ContactInfo:
    try:
        return ContactInfo(email=ContactService().get_recipient())
    except ContactConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error


@router.post("")
async def send_contact(
    reply_to: str = Form(),
    content: str = Form(),
    files: list[UploadFile] | None = None,
) -> ContactResult:
    try:
        message = ContactMessage(reply_to=reply_to, content=content)
    except ValidationError as error:
        detail = " ".join(item["msg"].removeprefix("Value error, ") for item in error.errors())
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, detail) from error

    attachments = [(file.filename or "file", await file.read()) for file in files or [] if file.filename]
    try:
        ContactService().send(message, attachments)
    except ValueError as error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(error)) from error
    except ContactConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error
    except (ResendError, OSError) as error:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "메일 서버에 보내지 못했습니다. 잠시 후 다시 시도해 주세요.") from error
    return ContactResult(sent=True, message="메일을 보냈습니다.")


@router.get("/admin/emails", dependencies=[Depends(require_admin)])
def list_emails(page: int = Query(1, ge=1)) -> MailPage:
    try:
        return MailPage(**mail_admin().list_emails(page))
    except ResendError as error:
        raise resend_failure(error) from error


@router.get("/admin/emails/{email_id}", dependencies=[Depends(require_admin)])
def get_email(email_id: str) -> MailDetail:
    try:
        return MailDetail(**mail_admin().get_email(email_id))
    except ResendError as error:
        raise resend_failure(error) from error


@router.post("/admin/emails", dependencies=[Depends(require_admin)])
def send_email(mail: ComposedMail) -> MailSendResult:
    try:
        return MailSendResult(id=mail_admin().send(mail))
    except ContactConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error
    except ResendError as error:
        raise resend_failure(error) from error
