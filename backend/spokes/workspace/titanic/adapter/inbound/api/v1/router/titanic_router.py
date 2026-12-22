from functools import lru_cache

from fastapi import APIRouter, HTTPException

from ..schema.titanic_schema import TitanicPredictionRequest, TitanicPreprocessRequest

from ......use_cases.dtos.extract_dto import FeatureStatDto, PreprocessResultDto
from ......use_cases.dtos.predict_dto import PredictInputDto, PredictResultDto
from ......use_cases.dtos.titanic_dto import ModelScoreDto
from ......use_cases.ports.extract_use_case import ExtractUseCase
from ......use_cases.ports.predict_use_case import PredictUseCase
from ......use_cases.interactors.extract_interactor import ExtractInteractor
from ......use_cases.interactors.predict_interactor import PredictInteractor
from ......use_cases.interactors.titanic_interactor import TitanicInteractor

router = APIRouter()
extract_use_case: ExtractUseCase = ExtractInteractor()


@router.get("/titanic")
def get_titanic() -> dict[str, list[dict[str, str | int | float]]]:
    stats = extract_use_case.get_summary_stats()
    return {
        "summary_stats": [
            {"label": "학습 데이터", "value": stats.train_count},
            {"label": "테스트 데이터", "value": stats.test_count},
            {"label": "학습 데이터 생존자", "value": stats.survivor_count},
            {"label": "학습 데이터 생존율", "value": stats.survival_rate},
        ],
    }


@router.get("/titanic/features")
def get_titanic_features() -> dict[str, list[FeatureStatDto]]:
    return {"columns": extract_use_case.get_feature_stats()}

@router.post("/titanic/preprocess")
def preprocess_titanic(data: TitanicPreprocessRequest) -> PreprocessResultDto:
    if not set(data.columns) - {"Survived"}:
        raise HTTPException(400, "학습에 사용할 피처를 하나 이상 선택하세요.")
    return extract_use_case.preprocess_train(
        columns=list(data.columns),
        age_method=data.age_method,
        pclass_scale=data.pclass_scale,
    )


@lru_cache(maxsize=1)
def _trained_service() -> tuple[TitanicInteractor, dict[str, dict[str, float]]]:
    service = TitanicInteractor()
    service.preprocess()
    scores = service.learning()
    service.postprocessing(service.best_strategy(scores))
    return service, scores


@lru_cache(maxsize=1)
def _predict_service() -> PredictUseCase:
    service, _ = _trained_service()
    return PredictInteractor(service)


@router.get("/titanic/models")
def get_titanic_models() -> dict[str, list[ModelScoreDto]]:
    service, scores = _trained_service()
    return {"models": service.model_scores(scores)}


@router.post("/titanic/predict")
def predict_titanic(data: TitanicPredictionRequest) -> PredictResultDto:
    return _predict_service().predict(PredictInputDto(**data.model_dump()))


@router.get("/titanic/train")
def get_train_passengers():
    return None


@router.get("/titanic/test")
def get_test_passengers():
    return None


@router.get("/titanic/survivors")
def get_survivors():
    return None
