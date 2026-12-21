from typing import Literal

from pydantic import BaseModel, Field

TrainColumn = Literal[
    "PassengerId", "Survived", "Pclass", "Name", "Sex", "Age",
    "SibSp", "Parch", "Ticket", "Fare", "Cabin", "Embarked",
]

class TitanicPredictionRequest(BaseModel):
    gender: Literal["여성", "남성"]
    age: float = Field(ge=0, le=120, allow_inf_nan=False)
    cabin_class: Literal["1등석", "2등석", "3등석"]

class TitanicPreprocessRequest(BaseModel):
    columns: list[TrainColumn] = Field(max_length=12)
    age_method: Literal["유지", "중앙값 대체", "평균값 대체", "결측 행 제외", "이상치 행 제외"]
    pclass_scale: Literal["서열", "명목"]