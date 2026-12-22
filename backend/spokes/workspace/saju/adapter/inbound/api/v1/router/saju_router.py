from fastapi import APIRouter, HTTPException

from ..schema.saju_schema import SajuSchema

from ......domain.exceptions.saju_exception import SajuException
from ......use_cases.dtos.saju_dto import SajuDto, SajuResultDto
from ......use_cases.interactors.saju_interactor import SajuInteractor
from ......use_cases.ports.input.saju_use_case import SajuUseCase

router = APIRouter()
saju_use_case: SajuUseCase = SajuInteractor()


@router.post("/saju")
def get_saju(data: SajuSchema) -> SajuResultDto:
    try:
        return saju_use_case.calculate(SajuDto(**data.model_dump()))
    except SajuException as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
