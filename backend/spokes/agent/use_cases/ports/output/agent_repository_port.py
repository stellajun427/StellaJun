from abc import ABC, abstractmethod

from ....domain.entities.agent_entity import AgentEntity


class AgentRepositoryPort(ABC):
    """페르소나 저장소 출력 포트."""

    @abstractmethod
    def find(self, agent_id: str) -> AgentEntity | None:
        """페르소나를 찾는다. 없으면 None."""

    @abstractmethod
    def update(self, agent_id: str, persona: AgentEntity) -> None:
        """있는 페르소나를 바꿔 저장한다. 없으면 AgentException."""
