from abc import ABC, abstractmethod
from typing import BinaryIO


class FeatureRepositoryPort(ABC):
    """피처 데이터 파일 저장소 출력 포트."""

    @abstractmethod
    def save(self, filename: str, content: BinaryIO) -> None:
        """새 파일로 저장한다. 같은 이름이 있으면 FeatureConflictError, 저장 실패는 OSError."""
