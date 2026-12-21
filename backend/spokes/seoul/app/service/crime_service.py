from pathlib import Path

import pandas as pd

from ...domain.model.crime_model import CrimeModel

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
SOURCE_FILE = DATA_DIR / "crime.csv"
YEAR = 2021
OUTPUT_FILE = DATA_DIR / "crime_2021.csv"


class CrimeService:
    def __init__(self):
        self.data_dir = DATA_DIR

    def read_crime_2021(self) -> list[CrimeModel]:
        """Sum 2021 occurrences and arrests of all crime types per district."""
        frame = pd.read_csv(SOURCE_FILE, skiprows=[1])
        frame = frame[frame["기준년"] == YEAR]
        totals = frame.groupby("시군구")[["발생(건)", "검거(건)"]].sum()
        return [
            CrimeModel(gu=gu, occurrence_count=int(row["발생(건)"]), arrest_count=int(row["검거(건)"]))
            for gu, row in totals.iterrows()
        ]

    def save_crime_2021(self) -> list[CrimeModel]:
        """Save the 2021 district crime totals to crime_2021.csv."""
        crimes = self.read_crime_2021()
        pd.DataFrame([crime.model_dump() for crime in crimes]).to_csv(
            OUTPUT_FILE, index=False, encoding="utf-8-sig"
        )
        return crimes
