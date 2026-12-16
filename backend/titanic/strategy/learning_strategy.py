from abc import ABC, abstractmethod

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, StandardScaler

class LearningStrategy(ABC):
    name: str

    @abstractmethod
    def create_model(self):
        """Return a new scikit-learn estimator."""

    def create_pipeline(self) -> Pipeline:
        preprocessing = ColumnTransformer(
            [
                # 1/2 inputs become a single 0/1 column.
                ("binary", OneHotEncoder(drop="if_binary"), ["Gender"]),
                ("nominal", OneHotEncoder(handle_unknown="ignore"),
                 ["Title", "Embarked"]),
                # AgeGroup 0 means missing: impute it and flag it instead of
                # treating it as the lowest age band.
                ("ordinal", make_pipeline(
                    SimpleImputer(missing_values=0, strategy="median", add_indicator=True),
                    StandardScaler(),
                 ), ["Pclass", "AgeGroup"]),
                # Fare is right-skewed, so log-scale it before standardizing.
                ("continuous", make_pipeline(
                    SimpleImputer(strategy="median"),
                    FunctionTransformer(np.log1p),
                    StandardScaler(),
                 ), ["Fare"]),
            ],
            sparse_threshold=0.0,  # GaussianNB needs dense input.
        )
        return Pipeline([
            ("preprocessing", preprocessing),
            ("model", self.create_model()),
        ])

    def execute(self, train: pd.DataFrame, label: pd.Series) -> dict[str, float]:
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        scores = cross_val_score(
            self.create_pipeline(), train, label,
            cv=cv, scoring="accuracy", error_score="raise",
        )
        return {"mean": float(scores.mean()), "std": float(scores.std())}
