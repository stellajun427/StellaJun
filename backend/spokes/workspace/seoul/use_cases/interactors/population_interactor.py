from pathlib import Path

import pandas as pd

from ...domain.entities.population_model import PopulationModel
from ..ports.population_use_case import PopulationUseCase

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
SOURCE_FILE = DATA_DIR / "population.csv"
YEAR = 2025
OUTPUT_FILE = DATA_DIR / "population_2025.csv"


class PopulationInteractor(PopulationUseCase):
    def __init__(self):
        self.data_dir = DATA_DIR

    def read_population_2025(self) -> list[PopulationModel]:
        """Read 2025 households and population per district, excluding the total row."""
        frame = pd.read_csv(SOURCE_FILE, skiprows=[1])
        frame = frame[(frame["통계연도"] == YEAR) & (frame["구명"].str.strip() != "계")]
        return [
            PopulationModel(
                gu=row["구명"].strip(),
                household_count=int(row["세대수"]),
                population=int(row["인구수"]),
                male_population=int(row["남자인구수"]),
                female_population=int(row["여자인구수"]),
            )
            for _, row in frame.iterrows()
        ]

    def save_population_2025(self) -> list[PopulationModel]:
        """Save the 2025 district population to population_2025.csv."""
        populations = self.read_population_2025()
        pd.DataFrame([population.model_dump() for population in populations]).to_csv(
            OUTPUT_FILE, index=False, encoding="utf-8-sig"
        )
        return populations
