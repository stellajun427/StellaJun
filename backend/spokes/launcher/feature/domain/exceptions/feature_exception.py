class FeatureException(ValueError):
    """업로드할 수 없는 파일(이름·확장자가 잘못됐거나 빈 파일)."""


class FeatureConflictError(Exception):
    """같은 이름의 파일이 이미 있다."""
