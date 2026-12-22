from ...domain.services.saju_service import SajuService
from ..dtos.saju_dto import SajuDto, SajuResultDto
from ..ports.input.saju_use_case import SajuUseCase


class SajuInteractor(SajuUseCase):
    def __init__(self, saju_service: SajuService | None = None):
        self.saju_service = saju_service or SajuService()

    def calculate(self, data: SajuDto) -> SajuResultDto:
        saju = self.saju_service.calculate(data.birth_date, data.birth_time)
        return SajuResultDto.model_validate(saju.model_dump())
