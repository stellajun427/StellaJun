from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import ValidationError
from fastapi.responses import HTMLResponse

from ...domain.handler.allocation_handler import AllocationError
from ...domain.model.allocation_request import AllocationParams
from ...domain.model.allocation_result import AllocationResult
from ...domain.model.seoul_model import CorrelationData, CrimeTypeData, District, MapData, PoliceStation
from ...app.service.seoul_service import SeoulService

router = APIRouter(prefix="/seoul", tags=["seoul"])

MapColumn = Literal["occurrence_count", "crime_per_10000", "arrest_count", "cctv_count", "population"]


@router.get("/districts")
def get_districts() -> list[District]:
    return [District(**row) for row in SeoulService().get_districts()]


@router.get("/police-stations")
def get_police_stations() -> list[PoliceStation]:
    return [PoliceStation(**row) for row in SeoulService().get_police_stations()]


@router.get("/map-data")
def get_map_data() -> MapData:
    return MapData(**SeoulService().get_map_data())


@router.get("/correlation")
def get_correlation() -> CorrelationData:
    return CorrelationData(**SeoulService().get_correlation())


@router.get("/crime-types")
def get_crime_types() -> CrimeTypeData:
    return CrimeTypeData(**SeoulService().get_crime_types())


@router.get("/map", response_class=HTMLResponse)
def get_map(column: MapColumn = "occurrence_count") -> str:
    return SeoulService().render_map(column)


@router.post("/allocation")
def simulate_allocation(params: AllocationParams) -> AllocationResult:
    try:
        return SeoulService().simulate_allocation(params)
    except ValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=" / ".join(error["msg"].removeprefix("Value error, ") for error in e.errors()),
        )
    except AllocationError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(e))
