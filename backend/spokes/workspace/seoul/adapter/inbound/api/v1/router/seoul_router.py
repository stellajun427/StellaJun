from fastapi import APIRouter, HTTPException, status
from fastapi.responses import HTMLResponse
from pydantic import ValidationError

from ..schema.seoul_schema import AllocationSimulationRequest, MapColumn

from ......domain.handler.allocation_handler import AllocationError
from ......use_cases.dtos.allocation_dto import AllocationResult
from ......use_cases.dtos.seoul_dto import CorrelationData, CrimeTypeData, District, MapData, PoliceStation
from ......use_cases.interactors.seoul_interactor import SeoulInteractor
from ......use_cases.ports.seoul_use_case import SeoulUseCase

router = APIRouter(prefix="/seoul", tags=["seoul"])
seoul_use_case: SeoulUseCase = SeoulInteractor()


@router.get("/districts")
def get_districts() -> list[District]:
    return seoul_use_case.get_districts()


@router.get("/police-stations")
def get_police_stations() -> list[PoliceStation]:
    return seoul_use_case.get_police_stations()


@router.get("/map-data")
def get_map_data() -> MapData:
    return seoul_use_case.get_map_data()


@router.get("/correlation")
def get_correlation() -> CorrelationData:
    return seoul_use_case.get_correlation()


@router.get("/crime-types")
def get_crime_types() -> CrimeTypeData:
    return seoul_use_case.get_crime_types()


@router.get("/map", response_class=HTMLResponse)
def get_map(column: MapColumn = "occurrence_count") -> str:
    return seoul_use_case.render_map(column)


@router.post("/allocation")
def simulate_allocation(params: AllocationSimulationRequest) -> AllocationResult:
    try:
        return seoul_use_case.simulate_allocation(params)
    except ValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=" / ".join(error["msg"].removeprefix("Value error, ") for error in e.errors()),
        )
    except AllocationError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(e))
