from ...domain.exceptions.contact_exception import AdminConfigError
from ..ports.input.admin_use_case import AdminUseCase
from ..ports.output.admin_gateway_port import AdminGatewayPort


class AdminInteractor(AdminUseCase):
    def __init__(self, admin_gateway: AdminGatewayPort):
        self.admin_gateway = admin_gateway

    def get_admin_email(self, access_token: str | None) -> str | None:
        admin_emails = self.admin_gateway.admin_emails()
        if not admin_emails:
            raise AdminConfigError("관리자 이메일(ADMIN_EMAILS)이 설정되지 않았습니다.")
        if not access_token:
            return None
        email = self.admin_gateway.get_user_email(access_token)
        if not email:
            return None
        if email.lower() not in admin_emails:
            raise PermissionError("관리자 계정이 아닙니다.")
        return email
