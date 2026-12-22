import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.spokes.workspace.seoul.domain.builder.allocation_builder import AllocationBuilder
from backend.spokes.workspace.seoul.domain.handler.allocation_handler import AllocationError
from backend.spokes.workspace.seoul.domain.handler.budget_handler import BudgetHandler
from backend.spokes.workspace.seoul.domain.entities.allocation_request import AllocationParams, AllocationRequest, DemandWeights
from backend.spokes.workspace.seoul.domain.entities.seoul_model import DistrictDemand
from backend.spokes.workspace.seoul.use_cases.interactors.allocation_interactor import STRATEGIES, AllocationInteractor

DISTRICTS = [
    DistrictDemand(
        gu=f"구{index:02d}",
        population=100_000 + index * 20_000,
        demand_score=index / 24,
        cctv_count=3000 + index * 100,
        occurrence_count=2000 + index * 150,
        arrest_count=1500 + index * 60,
    )
    for index in range(25)
]


def test_builder_builds_request():
    request = (
        AllocationBuilder()
        .set_year(2027)
        .set_total_cctv(1000)
        .set_minimum_per_district(10)
        .set_maximum_per_district(150)
        .set_strategy("greedy")
        .build()
    )
    assert request == AllocationRequest(strategy="greedy")


def test_builder_applies_screen_params_and_keeps_defaults():
    params = AllocationParams(total_cctv=500, strategy="weighted", weights=DemandWeights(crime_rate=1, cctv_shortage=0, population=0, arrest_gap=0))
    request = AllocationBuilder().set_params(params).build()
    assert request.total_cctv == 500
    assert request.strategy == "weighted"
    assert request.weights.crime_rate == 1
    assert (request.year, request.minimum_per_district, request.maximum_per_district) == (2027, 10, 150)


@pytest.mark.parametrize("strategy", sorted(STRATEGIES))
def test_strategy_keeps_total_and_limits(strategy):
    request = AllocationRequest(strategy=strategy)
    allocations = STRATEGIES[strategy].allocate(DISTRICTS, request)
    assert sum(allocations.values()) == 1000
    assert all(10 <= count <= 150 for count in allocations.values())
    assert set(allocations) == {district.gu for district in DISTRICTS}


def test_equal_strategy_gives_same_count():
    allocations = STRATEGIES["equal"].allocate(DISTRICTS, AllocationRequest(strategy="equal"))
    assert set(allocations.values()) == {40}


def test_integer_programming_fills_highest_scores_first():
    allocations = STRATEGIES["integer_programming"].allocate(DISTRICTS, AllocationRequest())
    # 250 minimum + 750 extra: the top 5 scores take 140 more each (700), the 6th gets the last 50.
    assert [allocations[f"구{index:02d}"] for index in range(24, 19, -1)] == [150] * 5
    assert allocations["구19"] == 60
    assert allocations["구18"] == 10


def test_budget_handler_rejects_wrong_total():
    with pytest.raises(AllocationError):
        BudgetHandler().handle(AllocationRequest(), {"구00": 999})


def test_infeasible_request_is_rejected():
    with pytest.raises(AllocationError):
        AllocationInteractor().allocate(AllocationRequest(total_cctv=5000), DISTRICTS)


def test_allocation_endpoint():
    client = TestClient(app)
    response = client.post("/seoul/allocation", json={})
    assert response.status_code == 200
    body = response.json()
    assert len(body["allocations"]) == 25
    assert sum(row["allocated"] for row in body["allocations"]) == 1000
    assert len(body["checks"]) == 3

    assert client.post("/seoul/allocation", json={"total_cctv": 5000}).status_code == 422
    assert client.post("/seoul/allocation", json={"maximum_per_district": 200}).status_code == 422
    response = client.post("/seoul/allocation", json={"minimum_per_district": 200})
    assert response.status_code == 422
    assert "최소" in response.json()["detail"]

    custom = client.post("/seoul/allocation", json={"total_cctv": 500, "strategy": "equal"}).json()
    assert {row["allocated"] for row in custom["allocations"]} == {20}


def test_correlation_and_crime_type_endpoints():
    client = TestClient(app)
    correlation = client.get("/seoul/correlation").json()
    assert len(correlation["points"]) == 25
    assert all(-1 <= pair["r"] <= 1 for pair in correlation["pairs"])

    crime_types = client.get("/seoul/crime-types").json()
    assert crime_types["crime_types"] == ["강간·강제추행", "강도", "살인", "절도", "폭력"]
    assert len(crime_types["rows"]) == 25
    rates = [row["clearance_rate"] for row in crime_types["rows"]]
    assert rates == sorted(rates, reverse=True)


def test_arrest_rate_strategy_beats_every_other_strategy_on_expected_arrests():
    request = AllocationRequest(strategy="arrest_rate")
    by_gu = {district.gu: district for district in DISTRICTS}

    def expected(allocations):
        return sum(by_gu[gu].expected_arrests(count) for gu, count in allocations.items())

    best = expected(STRATEGIES["arrest_rate"].allocate(DISTRICTS, request))
    for name, strategy in STRATEGIES.items():
        assert expected(strategy.allocate(DISTRICTS, request)) <= best + 1e-9, name


def test_allocation_reports_expected_arrest_rate():
    body = TestClient(app).post("/seoul/allocation", json={"strategy": "arrest_rate"}).json()
    assert body["expected_arrest_rate"] > body["current_arrest_rate"]
    assert all(row["expected_arrest_rate"] >= row["current_arrest_rate"] for row in body["allocations"])
