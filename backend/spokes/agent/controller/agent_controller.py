from fastapi import APIRouter, Depends, HTTPException, status

from ..model.agent_model import AgentModel
from ..service.agent_service import AgentService

if __package__ and __package__.startswith("backend."):
    from backend.spokes.admin.contact.controller.contact_controller import require_admin
else:
    from backend.spokes.admin.contact.controller.contact_controller import require_admin

router = APIRouter(prefix="/agent", tags=["agent"])


def not_found(agent_id: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, f"'{agent_id}' 에이전트가 없습니다.")


@router.get("/personas/{agent_id}")
def get_persona(agent_id: str) -> AgentModel:
    try:
        return AgentService().get_persona(agent_id)
    except KeyError as error:
        raise not_found(agent_id) from error


@router.post("/admin/personas/{agent_id}", dependencies=[Depends(require_admin)])
def save_persona(agent_id: str, persona: AgentModel) -> AgentModel:
    try:
        return AgentService().save_persona(agent_id, persona)
    except KeyError as error:
        raise not_found(agent_id) from error
    except OSError as error:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "페르소나를 저장하지 못했습니다.") from error
