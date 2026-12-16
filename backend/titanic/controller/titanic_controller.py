from functools import lru_cache
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..service import extract_service
from ..service.predict_service import PredictService
from ..service.titanic_service import TitanicService

router = APIRouter()

TrainColumn = Literal[
    "PassengerId", "Survived", "Pclass", "Name", "Sex", "Age",
    "SibSp", "Parch", "Ticket", "Fare", "Cabin", "Embarked",
]


@router.get("/titanic")
def get_titanic() -> dict[str, list[dict[str, str | int | float]]]:
    stats = extract_service.get_summary_stats()
    return {
        "summary_stats": [
            {"label": "학습 데이터", "value": stats["train_count"]},
            {"label": "테스트 데이터", "value": stats["test_count"]},
            {"label": "학습 데이터 생존자", "value": stats["survivor_count"]},
            {"label": "학습 데이터 생존율", "value": stats["survival_rate"]},
        ],
    }


@router.get("/titanic/features")
def get_titanic_features() -> dict[str, list[dict]]:
    return {"columns": extract_service.get_feature_stats()}


class TitanicPreprocessRequest(BaseModel):
    columns: list[TrainColumn] = Field(max_length=12)
    age_method: Literal["유지", "중앙값 대체", "평균값 대체", "결측 행 제외", "이상치 행 제외"]
    pclass_scale: Literal["서열", "명목"]


@router.post("/titanic/preprocess")
def preprocess_titanic(data: TitanicPreprocessRequest) -> dict:
    if not set(data.columns) - {"Survived"}:
        raise HTTPException(400, "학습에 사용할 피처를 하나 이상 선택하세요.")
    return extract_service.preprocess_train(
        columns=list(data.columns),
        age_method=data.age_method,
        pclass_scale=data.pclass_scale,
    )


@lru_cache(maxsize=1)
def _trained_service() -> tuple[TitanicService, dict[str, dict[str, float]]]:
    service = TitanicService()
    service.preprocess()
    scores = service.learning()
    service.postprocessing(service.best_strategy(scores))
    return service, scores


@lru_cache(maxsize=1)
def _predict_service() -> PredictService:
    service, _ = _trained_service()
    return PredictService(service)


def _model_scores() -> list[dict[str, str | float]]:
    _, scores = _trained_service()
    return [
        {"name": name, "mean": round(score["mean"], 4), "std": round(score["std"], 4)}
        for name, score in sorted(scores.items(), key=lambda item: -item[1]["mean"])
    ]


@router.get("/titanic/models")
def get_titanic_models() -> dict[str, list[dict[str, str | float]]]:
    return {"models": _model_scores()}


class TitanicPredictionRequest(BaseModel):
    gender: Literal["여성", "남성"]
    age: float = Field(ge=0, le=120, allow_inf_nan=False)
    cabin_class: Literal["1등석", "2등석", "3등석"]


@router.post("/titanic/predict")
def predict_titanic(data: TitanicPredictionRequest) -> dict[str, bool | str]:
    predictor = _predict_service()
    survived = predictor.predict(
        gender=data.gender, age=data.age, cabin_class=data.cabin_class
    )
    return {"survived": survived, "model": predictor.model_name}


@router.get("/titanic/train")
def get_train_passengers():
    return None


@router.get("/titanic/test")
def get_test_passengers():
    return None


@router.get("/titanic/survivors")
def get_survivors():
    return None
