import csv
from functools import lru_cache
from pathlib import Path

import pandas as pd

from ..ports.input.extract_use_case import ExtractUseCase
from ..dtos.extract_dto import (
    FeatureStatDto, OutlierDto, PreprocessResultDto, PreprocessRowDto, ScaleDto, SummaryStatsDto,
)

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
TRAIN_COLUMNS = [
    "PassengerId", "Survived", "Pclass", "Name", "Sex", "Age",
    "SibSp", "Parch", "Ticket", "Fare", "Cabin", "Embarked",
]
LABEL_COLUMN = "Survived"
OUTLIER_COLUMNS = ["Age", "Fare"]
DTYPE_NAMES = {"i": "정수", "f": "실수"}


def read_csv(filename: str) -> list[dict[str, str]]:
    with (DATA_DIR / filename).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def read_train() -> list[dict[str, str]]:
    return read_csv("train.csv")


@lru_cache(maxsize=1)
def _train_frame() -> pd.DataFrame:
    return pd.read_csv(DATA_DIR / "train.csv")


def _iqr_bounds(values: pd.Series) -> tuple[float, float]:
    q1, q3 = values.quantile(0.25), values.quantile(0.75)
    iqr = q3 - q1
    return float(q1 - 1.5 * iqr), float(q3 + 1.5 * iqr)


def _format_number(value: float) -> str:
    return f"{round(value, 2):g}"


class ExtractInteractor(ExtractUseCase):
    """학습 데이터를 요약하고 전처리한다."""

    def get_summary_stats(self) -> SummaryStatsDto:
        train = _train_frame()
        train_count = len(train)
        survivor_count = int(train[LABEL_COLUMN].sum())
        return SummaryStatsDto(
            train_count=train_count,
            test_count=len(read_csv("test.csv")),
            survivor_count=survivor_count,
            survival_rate=round(survivor_count / train_count * 100, 1) if train_count else 0,
        )


    def get_feature_stats(self) -> list[FeatureStatDto]:
        train = _train_frame()
        stats = []
        for column in TRAIN_COLUMNS:
            values = train[column]
            missing = int(values.isna().sum())
            outliers = None
            if column in OUTLIER_COLUMNS:
                present = values.dropna()
                lower, upper = _iqr_bounds(present)
                outliers = OutlierDto(
                    count=int(((present < lower) | (present > upper)).sum()),
                    lower=round(lower, 4),
                    upper=round(upper, 4),
                )
            stats.append(FeatureStatDto(
                key=column,
                dtype=DTYPE_NAMES.get(values.dtype.kind, "문자열"),
                missing=missing,
                missing_rate=round(missing / len(train) * 100, 2),
                outliers=outliers,
            ))
        return stats


    def preprocess_train(
        self, columns: list[str], age_method: str, pclass_scale: str
    ) -> PreprocessResultDto:
        raw = pd.read_csv(DATA_DIR / "train.csv", dtype=str, keep_default_na=False)
        age = pd.to_numeric(raw["Age"].replace("", None))
        selected = [column for column in TRAIN_COLUMNS if column in columns or column == LABEL_COLUMN]
        changed = pd.DataFrame(False, index=raw.index, columns=selected)
        keep = pd.Series(True, index=raw.index)
        filled_count = 0

        if "Age" in selected and age_method != "유지":
            if age_method in ("중앙값 대체", "평균값 대체"):
                fill = age.median() if age_method == "중앙값 대체" else age.mean()
                missing = age.isna()
                raw.loc[missing, "Age"] = _format_number(fill)
                changed.loc[missing, "Age"] = True
                filled_count = int(missing.sum())
            elif age_method == "결측 행 제외":
                keep &= age.notna()
            elif age_method == "이상치 행 제외":
                lower, upper = _iqr_bounds(age.dropna())
                keep &= ~((age < lower) | (age > upper))

        result = raw.loc[keep, selected]
        changed = changed.loc[keep]
        scales = {
            "PassengerId": "명목", "Survived": "명목", "Pclass": pclass_scale,
            "Name": "명목", "Sex": "명목", "Age": "비율", "SibSp": "비율",
            "Parch": "비율", "Ticket": "명목", "Fare": "비율", "Cabin": "명목",
            "Embarked": "명목",
        }
        return PreprocessResultDto(
            before_count=len(raw),
            after_count=len(result),
            selected_count=len(selected) - 1,
            excluded_count=len(TRAIN_COLUMNS) - len(selected),
            filled_count=filled_count,
            columns=selected,
            scales=[ScaleDto(column=column, scale=scales[column]) for column in selected],
            rows=[
                PreprocessRowDto(
                    values={column: value or None for column, value in values.items()},
                    changed=[column for column in selected if flags[column]],
                )
                for values, flags in zip(
                    result.to_dict("records"), changed.to_dict("records")
                )
            ],
        )
