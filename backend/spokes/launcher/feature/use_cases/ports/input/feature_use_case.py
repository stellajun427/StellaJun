from abc import ABC, abstractmethod
from typing import BinaryIO

from ...dtos.feature_dto import FeatureDto, FeatureUploadDto


class FeatureUseCase(ABC):
    """피처 데이터 파일 업로드 입력 포트."""

    @abstractmethod
    def get_feature(self) -> FeatureDto:
        """상태 확인용 응답."""

    @abstractmethod
    def upload(self, filename: str, size: int | None, content: BinaryIO) -> FeatureUploadDto:
        """파일을 검사하고 저장한다. 잘못된 파일은 FeatureException, 같은 이름이 있으면 FeatureConflictError."""
