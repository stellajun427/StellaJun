import ntpath
from pathlib import PureWindowsPath

from ..constants.feature_constants import FeatureConstants
from ..exceptions.feature_exception import FeatureException


class FeatureService:
    """업로드 파일 이름과 크기를 검사한다. Windows에서도 안전한 단일 파일 이름만 허용한다."""

    @staticmethod
    def check_upload(filename: str, size: int | None) -> None:
        path = PureWindowsPath(filename)
        if (
            path.name != filename
            or path.suffix.lower() not in FeatureConstants.ALLOWED_EXTENSIONS
            or (ntpath.isreserved(filename) if hasattr(ntpath, "isreserved") else path.is_reserved())
            or any(char in FeatureConstants.FORBIDDEN_CHARS or ord(char) < 32 for char in filename)
        ):
            raise FeatureException("올바른 CSV, XLS 또는 XLSX 파일 이름을 사용하세요.")
        if not size:
            raise FeatureException("빈 파일은 업로드할 수 없습니다.")
