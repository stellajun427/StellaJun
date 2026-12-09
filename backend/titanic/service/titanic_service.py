import csv
from pathlib import Path


class TitanicService():

    def __init__(self):
        pass

    @staticmethod
    def extract_train_data() -> list[dict[str, str]]:
        train_path = Path(__file__).resolve().parents[1] / "data" / "train.csv"
        with train_path.open(encoding="utf-8", newline="") as train_file:
            train_data = list(csv.DictReader(train_file))

        print(f"Titanic train.csv rows: {len(train_data)}", flush=True)
        return train_data

    @staticmethod
    def predict_survival(*, gender: str, age: float, cabin_class: str) -> bool:
        if gender == "여성":
            return cabin_class != "3등석" or age < 40
        return age <= 12 and cabin_class != "3등석"

    @staticmethod
    def get_summary_stats() -> dict[str, int | float]:
        train_data = TitanicService.extract_train_data()
        train_count = len(train_data)
        survivor_count = sum(row["Survived"] == "1" for row in train_data)

        test_path = Path(__file__).resolve().parents[1] / "data" / "test.csv"
        with test_path.open(encoding="utf-8", newline="") as test_file:
            test_count = sum(1 for _ in csv.DictReader(test_file))

        return {
            "train_count": train_count,
            "test_count": test_count,
            "survivor_count": survivor_count,
            "survival_rate": round(survivor_count / train_count * 100, 1) if train_count else 0,
        }


if __name__ == "__main__":
    data = TitanicService.extract_train_data()