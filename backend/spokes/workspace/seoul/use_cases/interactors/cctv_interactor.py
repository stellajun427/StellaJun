from pathlib import Path

import pandas as pd

from ...domain.entities.cctv_model import CctvModel
from ..ports.cctv_use_case import CctvUseCase

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
SOURCE_FILE = DATA_DIR / "cctv.xlsx"
YEAR = "2025년"
OUTPUT_FILE = DATA_DIR / "cctv_2025.csv"


class CctvInteractor(CctvUseCase):
    def __init__(self):
        self.data_dir = DATA_DIR

    def read_cctv_2025(self) -> list[CctvModel]:
        """Read district CCTV counts for 2025 from cctv.xlsx, excluding the total row."""
        frame = pd.read_excel(SOURCE_FILE, engine="calamine", header=2)
        frame = frame[["구분", YEAR]].dropna(subset=["구분"])
        frame = frame[frame["구분"].astype(str).str.strip() != "계"]
        return [
            CctvModel(gu=str(row["구분"]).strip(), cctv_count=int(row[YEAR]))
            for _, row in frame.iterrows()
        ]

    def save_cctv_2025(self) -> list[CctvModel]:
        """Save the 2025 district CCTV counts to cctv_2025.csv."""
        cctvs = self.read_cctv_2025()
        pd.DataFrame([cctv.model_dump() for cctv in cctvs]).to_csv(
            OUTPUT_FILE, index=False, encoding="utf-8-sig"
        )
        return cctvs
