from abc import ABC, abstractmethod
from pathlib import Path

from ...domain.strategies.learning_strategy import LearningStrategy
from ..dtos.titanic_dto import ModelScoreDto


class TitanicUseCase(ABC):
    """학습 전략을 고르고 학습·평가·예측·제출하는 입력 포트."""

    @abstractmethod
    def preprocess(self) -> None:
        """학습·테스트 CSV를 읽어 승객마다 피처로 인코딩한다."""

    @abstractmethod
    def modeling(self, strategy: LearningStrategy) -> None:
        """사용할 학습 전략을 선택하거나 바꾼다."""

    @abstractmethod
    def learning(
        self, strategy: LearningStrategy | None = None
    ) -> dict[str, dict[str, float]]:
        """전략 하나(없으면 전체)를 교차 검증해 전략별 mean·std를 돌려준다."""

    @abstractmethod
    def postprocessing(self, strategy: LearningStrategy | None = None) -> list[int]:
        """선택한 전략으로 전체 학습 데이터를 학습하고 테스트 데이터를 예측한다."""

    @abstractmethod
    def submit(self, output_path: str | Path | None = None) -> list[dict[str, int]]:
        """Kaggle 제출 데이터를 돌려주고, 경로가 있으면 CSV로 저장한다."""

    @abstractmethod
    def best_strategy(self, scores: dict[str, dict[str, float]]) -> LearningStrategy:
        """교차 검증 평균 정확도가 가장 높은 전략을 돌려준다."""

    @abstractmethod
    def model_scores(self, scores: dict[str, dict[str, float]]) -> list[ModelScoreDto]:
        """교차 검증 점수를 정확도가 높은 순서로 정렬해 돌려준다."""
