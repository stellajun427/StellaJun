from pathlib import Path

import pandas as pd

from backend.spokes.workspace.titanic.domain.entities.titanic_model import TitanicModel
from backend.spokes.workspace.titanic.domain.strategies.decision_tree_strategy import DecisionTreeStrategy
from backend.spokes.workspace.titanic.domain.strategies.knn_strategy import KNNStrategy
from backend.spokes.workspace.titanic.domain.strategies.logistic_regression_strategy import LogisticRegressionStrategy
from backend.spokes.workspace.titanic.domain.strategies.naive_bayes_strategy import NaiveBayesStrategy
from backend.spokes.workspace.titanic.domain.strategies.random_forest_strategy import RandomForestStrategy
from backend.spokes.workspace.titanic.domain.strategies.support_vector_machine_strategy import SVMStrategy
from backend.spokes.workspace.titanic.domain.strategies.xgboost_strategy import XGBoostStrategy

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR.parent / "data"
TRAIN_PATH = DATA_DIR / "train.csv"
TEST_PATH = DATA_DIR / "test.csv"
SUBMISSION_PATH = BASE_DIR / "submission.csv"
TEST_ROW_COUNT = 418
STRATEGIES = [
    LogisticRegressionStrategy,
    DecisionTreeStrategy,
    RandomForestStrategy,
    SVMStrategy,
    NaiveBayesStrategy,
    KNNStrategy,
    XGBoostStrategy,
]


def build_features(raw: pd.DataFrame) -> pd.DataFrame:
    return pd.DataFrame([
        TitanicModel.from_row(record).to_features()
        for record in raw.to_dict("records")
    ])


def load_train() -> tuple[pd.DataFrame, pd.Series]:
    raw = pd.read_csv(TRAIN_PATH, keep_default_na=False)
    return build_features(raw), raw["Survived"].astype(int)


def main() -> None:
    train, label = load_train()
    raw_test = pd.read_csv(TEST_PATH, keep_default_na=False)
    test = build_features(raw_test)

    scores = {}
    for strategy_class in STRATEGIES:
        scores[strategy_class] = strategy_class().execute(train, label)
        score = scores[strategy_class]
        print(f"{strategy_class.name}: {score['mean']:.4f} +- {score['std']:.4f}")

    best_class = max(scores, key=lambda c: scores[c]["mean"])
    pipeline = best_class().create_pipeline().fit(train, label)
    submission = pd.DataFrame({
        "PassengerId": raw_test["PassengerId"].astype(int),
        "Survived": pipeline.predict(test).astype(int),
    })

    if len(submission) != TEST_ROW_COUNT:
        raise ValueError(f"Expected {TEST_ROW_COUNT} rows, got {len(submission)}.")
    submission.to_csv(SUBMISSION_PATH, index=False)
    print(f"Best: {best_class.name} -> {SUBMISSION_PATH} ({len(submission)} rows)")


if __name__ == "__main__":
    main()
