from ....domain.constants.contact_constants import ContactConstants
from ....use_cases.dtos.contact_dto import MailDetail, MailSummary


class ContactMapper:
    """Resend 메일 dict → 메일 DTO."""

    @staticmethod
    def as_list(value) -> list[str]:
        if not value:
            return []
        return [value] if isinstance(value, str) else list(value)

    def summary(self, email: dict) -> MailSummary:
        return MailSummary(
            id=email["id"],
            created_at=email.get("created_at", ""),
            sender=email.get("from", ""),
            to=self.as_list(email.get("to")),
            subject=email.get("subject") or ContactConstants.NO_SUBJECT,
            status=email.get("last_event") or "",
        )

    def detail(self, email: dict) -> MailDetail:
        return MailDetail(
            **self.summary(email).model_dump(),
            reply_to=self.as_list(email.get("reply_to")),
            text=email.get("text") or "",
            html=email.get("html") or "",
        )
