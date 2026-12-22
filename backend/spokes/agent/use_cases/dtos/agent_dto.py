from pydantic import BaseModel


class AgentDto(BaseModel):
    """페르소나 입출력 데이터."""

    name: str
    role: str
    personality: str
    greeting: str
    closing: str
