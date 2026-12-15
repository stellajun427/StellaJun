from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from ..service.extract_service import TitanicService

router = APIRouter()


@router.get("/titanic")
def get_titanic() -> dict[str, list[dict[str, str | int | float]]]:
    stats = TitanicService.get_summary_stats()
    return {
        "summary_stats": [
            {"label": "학습 데이터", "value": stats["train_count"]},
            {"label": "테스트 데이터", "value": stats["test_count"]},
            {"label": "학습 데이터 생존자", "value": stats["survivor_count"]},
            {"label": "학습 데이터 생존율", "value": stats["survival_rate"]},
        ],
    }

@router.get("/titanic/features")
def get_titanic_features() -> dict[str, dict[str, int | float | None]]:
    return TitanicService.get_feature_stats()


class TitanicPredictionRequest(BaseModel):
    gender: Literal["여성", "남성"]
    age: float = Field(ge=0, le=120, allow_inf_nan=False)
    cabin_class: Literal["1등석", "2등석", "3등석"]


@router.post("/titanic/predict")
def predict_titanic(data: TitanicPredictionRequest) -> dict[str, bool]:
    survived = TitanicService.predict_survival(
        gender=data.gender, age=data.age, cabin_class=data.cabin_class
    )
    return {"survived": survived}

@router.get("/titanic")
def get_titanic()->dict[str, int | float]:
    return TitanicService().extract_train_data()

@router.get("/titanic/train")
def get_train_passengers():
    return None

@router.get("/titanic/test")
def get_test_passengers():
    return None

@router.get("/titanic/survivors")
def get_survivors():
    return None
