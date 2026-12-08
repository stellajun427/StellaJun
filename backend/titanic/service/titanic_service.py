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

if __name__ == "__main__":
    data = TitanicService.extract_train_data()