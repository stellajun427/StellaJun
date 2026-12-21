from abc import ABC, abstractmethod

from ...dtos.extract_dto import FeatureStatDto, PreprocessResultDto, SummaryStatsDto


class ExtractUseCase(ABC):
    """타이타닉 학습 데이터를 요약하고 전처리하는 입력 포트."""

    @abstractmethod
    def get_summary_stats(self) -> SummaryStatsDto:
        """학습·테스트 데이터 수와 생존자 수, 생존율을 돌려준다."""

    @abstractmethod
    def get_feature_stats(self) -> list[FeatureStatDto]:
        """컬럼별 데이터타입, 결측 수·비율, 이상치(IQR) 정보를 돌려준다."""

    @abstractmethod
    def preprocess_train(
        self, columns: list[str], age_method: str, pclass_scale: str
    ) -> PreprocessResultDto:
        """선택한 컬럼과 나이 처리 방법, Pclass 척도로 학습 데이터를 전처리한다."""
