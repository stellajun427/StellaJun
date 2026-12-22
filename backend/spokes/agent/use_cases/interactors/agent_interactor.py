from ...domain.entities.agent_entity import AgentEntity
from ...domain.exceptions.agent_exception import AgentException
from ..dtos.agent_dto import AgentDto
from ..ports.input.agent_use_case import AgentUseCase
from ..ports.output.agent_repository_port import AgentRepositoryPort


class AgentInteractor(AgentUseCase):
    def __init__(self, agent_repository: AgentRepositoryPort):
        self.agent_repository = agent_repository

    def get_persona(self, agent_id: str) -> AgentDto:
        persona = self.agent_repository.find(agent_id)
        if persona is None:
            raise AgentException(agent_id)
        return AgentDto(**persona.model_dump())

    def save_persona(self, agent_id: str, persona: AgentDto) -> AgentDto:
        self.agent_repository.update(agent_id, AgentEntity(**persona.model_dump()))
        return persona
