from ...domain.exceptions.contact_exception import ContactException
from ..dtos.contact_dto import AddressBook, AddressEntry, AddressEntryDto
from ..ports.input.address_book_use_case import AddressBookUseCase
from ..ports.output.contact_repository_port import ContactRepositoryPort


class AddressBookInteractor(AddressBookUseCase):
    def __init__(self, contact_repository: ContactRepositoryPort):
        self.contact_repository = contact_repository

    def list_entries(self, access_token: str) -> AddressBook:
        return AddressBook(items=self.contact_repository.list_entries(access_token))

    def add_entry(self, access_token: str, entry: AddressEntryDto) -> AddressEntry:
        email = entry.email.lower()
        if any((item.email or "").lower() == email for item in self.contact_repository.list_entries(access_token)):
            raise ContactException("이미 주소록에 있는 이메일입니다.")
        return self.contact_repository.add_entry(access_token, entry)

    def delete_entry(self, access_token: str, entry_id: int) -> None:
        if not self.contact_repository.delete_entry(access_token, entry_id):
            raise LookupError("주소록에서 찾을 수 없습니다.")
