from pathlib import Path
import csv

import pandas as pd

from ...domain.entities.titanic_model import TitanicModel
from ..dtos.titanic_dto import ModelScoreDto
from ..ports.titanic_use_case import TitanicUseCase
from .extract_interactor import read_train, read_csv

from ...domain.strategies.learning_strategy import LearningStrategy
from ...domain.strategies.decision_tree_strategy import DecisionTreeStrategy
from ...domain.strategies.knn_strategy import KNNStrategy
from ...domain.strategies.random_forest_strategy import RandomForestStrategy
from ...domain.strategies.logistic_regression_strategy import LogisticRegressionStrategy
from ...domain.strategies.naive_bayes_strategy import NaiveBayesStrategy
from ...domain.strategies.support_vector_machine_strategy import SVMStrategy
from ...domain.strategies.xgboost_strategy import XGBoostStrategy


class TitanicInteractor(TitanicUseCase):
    """Context: organizes the workflow and delegates algorithms to strategies."""

    FEATURE_COLUMNS = [
        "Pclass", "Gender", "Title", "AgeGroup", "Fare", "Embarked",
    ]

    def __init__(self):
        self.train: pd.DataFrame | None = None
        self.label: pd.Series | None = None
        self.test: pd.DataFrame | None = None
        self.test_ids: list[int] = []

        self.strategy: LearningStrategy | None = None
        self.estimator = None
        self.predictions: list[int] | None = None

        self.strategies = [
            DecisionTreeStrategy(),
            RandomForestStrategy(),
            LogisticRegressionStrategy(),
            NaiveBayesStrategy(),
            SVMStrategy(),
            KNNStrategy(),
            XGBoostStrategy(),
        ]

    @staticmethod
    def encode_row(row: dict[str, str]) -> dict[str, int | float]:
        return TitanicModel.from_row(row).to_features()

    def preprocess(self) -> None:
        """Load CSV files and encode each passenger."""
        train_rows = read_train()
        test_rows = read_csv("test.csv")

        train = pd.DataFrame(
            [self.encode_row(row) for row in train_rows],
            columns=self.FEATURE_COLUMNS,
        )
        test = pd.DataFrame(
            [self.encode_row(row) for row in test_rows],
            columns=self.FEATURE_COLUMNS,
        )
        label = pd.Series(
            [int(row["Survived"]) for row in train_rows],
            name="Survived",
        )
        test_ids = [int(row["PassengerId"]) for row in test_rows]

        self.train, self.test, self.label, self.test_ids = (
            train, test, label, test_ids
        )
        self.estimator = None
        self.predictions = None

    def modeling(self, strategy: LearningStrategy) -> None:
        """Select or replace the learning strategy."""
        self.strategy = strategy
        self.estimator = None
        self.predictions = None

    def learning(
        self, strategy: LearningStrategy | None = None
    ) -> dict[str, dict[str, float]]:
        """Evaluate one strategy, or all of them if none has been selected."""
        self._require_preprocessed()

        selected = strategy if strategy is not None else self.strategy
        strategies = [selected] if selected is not None else self.strategies

        return {
            strategy.name: strategy.execute(self.train, self.label)
            for strategy in strategies
        }

    def postprocessing(
        self, strategy: LearningStrategy | None = None
    ) -> list[int]:
        """Fit the selected strategy on the full train set and predict."""
        self._require_preprocessed()

        selected = strategy if strategy is not None else self.strategy
        if selected is None:
            raise RuntimeError("modeling()으로 학습 전략을 먼저 선택하세요.")

        estimator = selected.create_pipeline()
        estimator.fit(self.train, self.label)
        predictions = [int(value) for value in estimator.predict(self.test)]

        self.strategy = selected
        self.estimator = estimator
        self.predictions = predictions

        return predictions

    def submit(
        self, output_path: str | Path | None = None
    ) -> list[dict[str, int]]:
        """Return Kaggle submission data; optionally save it to a local CSV."""
        if self.predictions is None:
            raise RuntimeError("postprocessing()을 먼저 실행하세요.")

        rows = [
            {"PassengerId": passenger_id, "Survived": survived}
            for passenger_id, survived in zip(self.test_ids, self.predictions)
        ]

        if output_path is not None:
            with Path(output_path).open(
                "w", encoding="utf-8", newline=""
            ) as file:
                writer = csv.DictWriter(
                    file, fieldnames=["PassengerId", "Survived"]
                )
                writer.writeheader()
                writer.writerows(rows)

        return rows

    def best_strategy(self, scores: dict[str, dict[str, float]]) -> LearningStrategy:
        """Return the strategy with the highest mean cross-validation accuracy."""
        best_name = max(scores, key=lambda name: scores[name]["mean"])
        return next(s for s in self.strategies if s.name == best_name)

    def model_scores(self, scores: dict[str, dict[str, float]]) -> list[ModelScoreDto]:
        """Return cross-validation scores sorted from the most accurate model."""
        return [
            ModelScoreDto(name=name, mean=round(score["mean"], 4), std=round(score["std"], 4))
            for name, score in sorted(scores.items(), key=lambda item: -item[1]["mean"])
        ]

    def _require_preprocessed(self) -> None:
        if self.train is None or self.test is None or self.label is None:
            raise RuntimeError("preprocess()를 먼저 실행하세요.")