from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


class AdminService:
    def __init__(self):
        self.data_dir = DATA_DIR
