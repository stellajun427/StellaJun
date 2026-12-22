class SajuException(ValueError):
    """사주를 계산할 수 없는 입력(시간대가 붙은 시각, 지원하지 않는 날짜)."""
