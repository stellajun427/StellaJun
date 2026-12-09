from fastapi import APIRouter

from ..service.titanic_service import TitanicService

router = APIRouter()


@router.get("/titanic")
def get_titanic() -> dict[str, list[dict[str, str | int | float]]]:
    stats = TitanicService.get_summary_stats()
    return {
        "summary_stats": [
            {"label": "학습 데이터", "value": stats["train_count"]},
            {"label": "테스트 데이터", "value": stats["test_count"]},
            {"label": "학습 데이터 생존자", "value": stats["survivor_count"]},
            {"label": "학습 데이터 생존율", "value": stats["survival_rate"]},
        ],
    }
