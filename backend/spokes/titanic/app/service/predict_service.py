import pandas as pd

from ...domain.entities.titanic_model import TitanicModel
from ..dtos.predict_dto import PredictInputDto, PredictResultDto
from .titanic_service import TitanicService


class PredictService:
    """Predicts one passenger with a TitanicService whose model is already fitted."""

    CABIN_CLASSES = {"1등석": 1, "2등석": 2, "3등석": 3}

    def __init__(self, titanic_service: TitanicService):
        if titanic_service.train is None or titanic_service.estimator is None:
            raise RuntimeError("preprocess()와 postprocessing()을 먼저 실행하세요.")
        self.train = titanic_service.train
        self.estimator = titanic_service.estimator
        self.model_name = titanic_service.strategy.name
        self.feature_columns = titanic_service.FEATURE_COLUMNS

    def predict(self, data: PredictInputDto) -> PredictResultDto:
        """Predict survival from gender, age and cabin class.

        The form only asks for gender, age and class, so the other model
        features are filled from the training data: the most common title for
        the same gender and the nearest age group, and the most common port and
        median fare for the same class.
        """
        gender, age = data.gender, data.age
        pclass = self.CABIN_CLASSES[data.cabin_class]
        passenger = TitanicModel(
            passenger_id=None, survived=None, pclass=pclass, name="",
            gender="female" if gender == "여성" else "male", age=str(age),
            sib_sp=None, parch=None, ticket=None, fare="", cabin=None, embarked="",
        ).to_features()

        train = self.train
        # Nearest known age group of the same gender (e.g. no women aged 65+).
        known = train[
            (train["Gender"] == passenger["Gender"]) & (train["AgeGroup"] != 0)
        ]
        distance = (known["AgeGroup"] - passenger["AgeGroup"]).abs()
        same_group = known[distance == distance.min()]
        same_class = train[train["Pclass"] == pclass]
        passenger["Title"] = int(same_group["Title"].mode().iloc[0])
        passenger["Embarked"] = int(same_class["Embarked"].mode().iloc[0])
        passenger["Fare"] = float(same_class["Fare"].median())

        row = pd.DataFrame([passenger], columns=self.feature_columns)
        survived = bool(self.estimator.predict(row)[0])
        return PredictResultDto(survived=survived, model=self.model_name)
