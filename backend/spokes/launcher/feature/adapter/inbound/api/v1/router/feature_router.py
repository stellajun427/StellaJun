from fastapi import APIRouter, HTTPException, UploadFile

from ......adapter.outbound.repository.file_feature_repository import FileFeatureRepository
from ......domain.exceptions.feature_exception import FeatureConflictError, FeatureException
from ......use_cases.dtos.feature_dto import FeatureDto, FeatureUploadDto
from ......use_cases.interactors.feature_interactor import FeatureInteractor
from ......use_cases.ports.input.feature_use_case import FeatureUseCase

router = APIRouter(prefix="/feature")
feature_use_case: FeatureUseCase = FeatureInteractor(FileFeatureRepository())


@router.get("")
def feature() -> FeatureDto:
    return feature_use_case.get_feature()


@router.post("/upload", status_code=201)
def upload_feature(file: UploadFile) -> FeatureUploadDto:
    try:
        return feature_use_case.upload(file.filename or "", file.size, file.file)
    except FeatureException as error:
        raise HTTPException(400, str(error)) from error
    except FeatureConflictError as error:
        raise HTTPException(409, "같은 이름의 파일이 있습니다. 이름을 변경해 주세요.") from error
    except OSError as error:
        raise HTTPException(500, "파일을 저장하지 못했습니다.") from error
