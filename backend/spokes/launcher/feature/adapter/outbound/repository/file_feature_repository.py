from pathlib import Path
from shutil import copyfileobj
from typing import BinaryIO

from ....domain.exceptions.feature_exception import FeatureConflictError
from ....use_cases.ports.output.feature_repository_port import FeatureRepositoryPort

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


class FileFeatureRepository(FeatureRepositoryPort):
    """업로드 파일을 feature/data/에 저장한다. 기존 파일은 덮어쓰지 않는다."""

    def __init__(self, data_dir: Path | None = None):
        self._data_dir = data_dir

    @property
    def data_dir(self) -> Path:
        # 기본 경로는 호출할 때 읽는다 (테스트에서 DATA_DIR을 바꿔 끼울 수 있게).
        return self._data_dir or DATA_DIR

    def save(self, filename: str, content: BinaryIO) -> None:
        destination = self.data_dir / filename
        try:
            self.data_dir.mkdir(parents=True, exist_ok=True)
            output = destination.open("xb")
            try:
                with output:
                    copyfileobj(content, output)
            except OSError:
                destination.unlink(missing_ok=True)
                raise
        except FileExistsError as error:
            raise FeatureConflictError(filename) from error
