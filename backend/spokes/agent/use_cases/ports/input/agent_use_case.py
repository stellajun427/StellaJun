from abc import ABC, abstractmethod

from ...dtos.agent_dto import AgentDto


class AgentUseCase(ABC):
    """에이전트 페르소나를 조회·수정하는 입력 포트."""

    @abstractmethod
    def get_persona(self, agent_id: str) -> AgentDto:
        """페르소나를 돌려준다. 없으면 AgentException."""

    @abstractmethod
    def save_persona(self, agent_id: str, persona: AgentDto) -> AgentDto:
        """있는 페르소나를 바꾸고 저장한 값을 돌려준다. 없으면 AgentException."""
