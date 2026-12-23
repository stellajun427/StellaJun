from fastapi import APIRouter, Depends, Form, HTTPException, Query, Request, UploadFile, status
from pydantic import ValidationError
from resend.exceptions import ResendError

from ..schema.contact_schema import AddressEntryRequest, ComposedMail, ContactMessage, InviteRequest, PasswordSetupRequest

from ......adapter.outbound.gateway.contact_gateway import ContactGateway
from ......adapter.outbound.gateway.supabase_admin_gateway import SupabaseAdminGateway
from ......adapter.outbound.repository.supabase_contact_repository import SupabaseContactRepository
from ......domain.exceptions.contact_exception import AdminConfigError, ContactConfigError, ContactException
from ......use_cases.dtos.contact_dto import (
    AddressBook, AddressEntry, AddressEntryDto, ComposedMailDto, ContactDto, ContactInfo, ContactResult, InviteInfo, InviteResult,
    MailDetail, MailPage, MailSendResult,
)
from ......use_cases.interactors.address_book_interactor import AddressBookInteractor
from ......use_cases.interactors.admin_interactor import AdminInteractor
from ......use_cases.interactors.contact_interactor import ContactInteractor
from ......use_cases.interactors.invite_interactor import InviteInteractor
from ......use_cases.interactors.mail_admin_interactor import MailAdminInteractor
from ......use_cases.ports.input.address_book_use_case import AddressBookUseCase
from ......use_cases.ports.input.admin_use_case import AdminUseCase
from ......use_cases.ports.input.contact_use_case import ContactUseCase
from ......use_cases.ports.input.invite_use_case import InviteUseCase
from ......use_cases.ports.input.mail_admin_use_case import MailAdminUseCase

router = APIRouter(prefix="/contact", tags=["contact"])
SESSION_COOKIE = "naebiseo_access"  # set by the Google login in main.py

contact_gateway = ContactGateway()
contact_use_case: ContactUseCase = ContactInteractor(contact_gateway)
mail_admin_use_case: MailAdminUseCase = MailAdminInteractor(contact_gateway)
admin_use_case: AdminUseCase = AdminInteractor(SupabaseAdminGateway())
contact_repository = SupabaseContactRepository()
address_book_use_case: AddressBookUseCase = AddressBookInteractor(contact_repository)
invite_use_case: InviteUseCase = InviteInteractor(contact_repository, contact_gateway)  # main.py /login도 쓴다


def require_admin(request: Request) -> str:
    try:
        email = admin_use_case.get_admin_email(request.cookies.get(SESSION_COOKIE))
    except AdminConfigError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error
    except PermissionError as error:
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(error)) from error
    if not email:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "관리자 계정으로 로그인해 주세요.")
    return email


def config_failure(error: ContactConfigError) -> HTTPException:
    return HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error))


def resend_failure(error: ResendError) -> HTTPException:
    if "restricted" in str(error).lower():
        return HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Resend API 키가 발송 전용입니다. Full access 키로 바꿔 주세요.")
    return HTTPException(status.HTTP_502_BAD_GATEWAY, "Resend에서 메일 정보를 가져오지 못했습니다.")


@router.get("")
def get_contact() -> ContactInfo:
    try:
        return ContactInfo(email=contact_use_case.get_recipient())
    except ContactConfigError as error:
        raise config_failure(error) from error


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
        contact_use_case.send(ContactDto(**message.model_dump()), attachments)
    except ValueError as error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(error)) from error
    except ContactConfigError as error:
        raise config_failure(error) from error
    except (ResendError, OSError) as error:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "메일 서버에 보내지 못했습니다. 잠시 후 다시 시도해 주세요.") from error
    return ContactResult(sent=True, message="메일을 보냈습니다.")


@router.get("/admin/emails", dependencies=[Depends(require_admin)])
def list_emails(page: int = Query(1, ge=1)) -> MailPage:
    try:
        return mail_admin_use_case.list_emails(page)
    except ContactConfigError as error:
        raise config_failure(error) from error
    except ResendError as error:
        raise resend_failure(error) from error


@router.get("/admin/emails/{email_id}", dependencies=[Depends(require_admin)])
def get_email(email_id: str) -> MailDetail:
    try:
        return mail_admin_use_case.get_email(email_id)
    except ContactConfigError as error:
        raise config_failure(error) from error
    except ResendError as error:
        raise resend_failure(error) from error


@router.post("/admin/emails", dependencies=[Depends(require_admin)])
def send_email(mail: ComposedMail) -> MailSendResult:
    try:
        return MailSendResult(id=mail_admin_use_case.send(ComposedMailDto(**mail.model_dump())))
    except ContactConfigError as error:
        raise config_failure(error) from error
    except ResendError as error:
        raise resend_failure(error) from error


def address_book_failure(error: Exception) -> HTTPException:
    if isinstance(error, AdminConfigError):
        return HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error))
    if isinstance(error, PermissionError):
        return HTTPException(status.HTTP_403_FORBIDDEN, str(error))
    print(f"[주소록 실패] {type(error).__name__}: {error}", flush=True)
    return HTTPException(status.HTTP_502_BAD_GATEWAY, "주소록을 처리하지 못했습니다. Supabase 권한(RLS 정책)을 확인해 주세요.")


@router.get("/admin/address-book", dependencies=[Depends(require_admin)])
def list_address_book(request: Request) -> AddressBook:
    try:
        return address_book_use_case.list_entries(request.cookies.get(SESSION_COOKIE, ""))
    except Exception as error:
        raise address_book_failure(error) from error


@router.post("/admin/address-book", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def add_address(entry: AddressEntryRequest, request: Request) -> AddressEntry:
    try:
        return address_book_use_case.add_entry(request.cookies.get(SESSION_COOKIE, ""), AddressEntryDto(**entry.model_dump()))
    except ContactException as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from error
    except Exception as error:
        raise address_book_failure(error) from error


@router.delete("/admin/address-book/{entry_id}", dependencies=[Depends(require_admin)])
def delete_address(entry_id: int, request: Request) -> dict:
    try:
        address_book_use_case.delete_entry(request.cookies.get(SESSION_COOKIE, ""), entry_id)
    except LookupError as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(error)) from error
    except Exception as error:
        raise address_book_failure(error) from error
    return {"ok": True}


@router.post("/admin/invites", dependencies=[Depends(require_admin)])
def send_invites(invite: InviteRequest, request: Request) -> InviteResult:
    """고른 주소록 회원에게 비밀번호 등록 초대 링크를 MAIL_FROM(도메인 주소)으로 일괄 발송한다."""
    try:
        return invite_use_case.send_invites(invite.entry_ids, request.headers.get("origin"))
    except LookupError as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(error)) from error
    except ContactConfigError as error:
        raise config_failure(error) from error
    except ResendError as error:
        print(f"[초대 메일 실패] {type(error).__name__}: {error}", flush=True)
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "초대 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.") from error
    except Exception as error:
        raise address_book_failure(error) from error


def invite_failure(error: Exception) -> HTTPException:
    if isinstance(error, LookupError):
        return HTTPException(status.HTTP_404_NOT_FOUND, str(error))
    return address_book_failure(error)


@router.get("/invite")
def get_invite(token: str = Query(min_length=1, max_length=200)) -> InviteInfo:
    """초대 링크가 살아 있는지 확인하고 주인 이름·이메일을 돌려준다."""
    try:
        return invite_use_case.get_invite(token)
    except Exception as error:
        raise invite_failure(error) from error


@router.post("/invite")
def accept_invite(setup: PasswordSetupRequest) -> InviteInfo:
    """초대 링크로 비밀번호를 등록한다 (password_hash에 bcrypt로 저장, 링크는 한 번 쓰면 없어진다)."""
    try:
        return invite_use_case.accept_invite(setup.token, setup.password)
    except Exception as error:
        raise invite_failure(error) from error
