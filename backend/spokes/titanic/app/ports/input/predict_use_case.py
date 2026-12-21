from abc import ABC, abstractmethod

from ...dtos.predict_dto import PredictInputDto, PredictResultDto


class PredictUseCase(ABC):
    """승객 한 명의 생존 여부를 예측하는 입력 포트."""

    @abstractmethod
    def predict(self, data: PredictInputDto) -> PredictResultDto:
        """성별·나이·객실 등급으로 생존 여부와 사용한 모델 이름을 돌려준다."""
