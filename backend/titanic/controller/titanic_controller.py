from fastapi import APIRouter

router = APIRouter()


@router.get("/titanic")
async def get_titanic():
    return {
        "summary_stats": [
            {"label": "학습 데이터", "value": 0},
            {"label": "테스트 데이터", "value": 0},
            {"label": "학습 데이터 생존자", "value": 0},
            {"label": "학습 데이터 생존율", "value": 0},
        ],
    }