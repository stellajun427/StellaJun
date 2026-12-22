from fastapi import APIRouter, HTTPException

if __package__ == "controller":
    from backend.spokes.workspace.saju.model.saju_model import SajuRequest
    from backend.spokes.workspace.saju.service.saju_service import calculate_saju
else:
    from ..model.saju_model import SajuRequest
    from ..service.saju_service import calculate_saju


router = APIRouter()


@router.post("/saju")
def get_saju(data: SajuRequest) -> dict[str, dict[str, str] | str]:
    if data.birth_time.tzinfo is not None:
        raise HTTPException(status_code=422, detail="한국 현지 시각을 입력하세요.")
    try:
        return calculate_saju(data.birth_date, data.birth_time)
    except OverflowError as error:
        raise HTTPException(status_code=422, detail="지원하지 않는 생년월일입니다.") from error
