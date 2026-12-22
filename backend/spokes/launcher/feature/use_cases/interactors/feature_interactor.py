from typing import BinaryIO

from ...domain.entities.feature_entity import FeatureEntity
from ...domain.services.feature_service import FeatureService
from ..dtos.feature_dto import FeatureDto, FeatureUploadDto
from ..ports.input.feature_use_case import FeatureUseCase
from ..ports.output.feature_repository_port import FeatureRepositoryPort


class FeatureInteractor(FeatureUseCase):
    def __init__(self, feature_repository: FeatureRepositoryPort, feature_service: FeatureService | None = None):
        self.feature_repository = feature_repository
        self.feature_service = feature_service or FeatureService()

    def get_feature(self) -> FeatureDto:
        return FeatureDto(message="123")

    def upload(self, filename: str, size: int | None, content: BinaryIO) -> FeatureUploadDto:
        self.feature_service.check_upload(filename, size)
        self.feature_repository.save(filename, content)
        return FeatureUploadDto(**FeatureEntity(filename=filename, size=size).model_dump())
