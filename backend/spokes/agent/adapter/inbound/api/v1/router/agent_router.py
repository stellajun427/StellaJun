from fastapi import APIRouter, Depends, HTTPException, status

from backend.spokes.admin.contact.adapter.inbound.api.v1.router.contact_router import require_admin

from ..schema.agent_schema import AgentSchema

from ......adapter.outbound.repository.json_agent_repository import JsonAgentRepository
from ......domain.exceptions.agent_exception import AgentException
from ......use_cases.dtos.agent_dto import AgentDto
from ......use_cases.interactors.agent_interactor import AgentInteractor
from ......use_cases.ports.input.agent_use_case import AgentUseCase

router = APIRouter(prefix="/agent", tags=["agent"])
agent_use_case: AgentUseCase = AgentInteractor(JsonAgentRepository())


def not_found(agent_id: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, f"'{agent_id}' 에이전트가 없습니다.")


@router.get("/personas/{agent_id}")
def get_persona(agent_id: str) -> AgentDto:
    try:
        return agent_use_case.get_persona(agent_id)
    except AgentException as error:
        raise not_found(agent_id) from error


@router.post("/admin/personas/{agent_id}", dependencies=[Depends(require_admin)])
def save_persona(agent_id: str, persona: AgentSchema) -> AgentDto:
    try:
        return agent_use_case.save_persona(agent_id, AgentDto(**persona.model_dump()))
    except AgentException as error:
        raise not_found(agent_id) from error
    except OSError as error:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "페르소나를 저장하지 못했습니다.") from error
