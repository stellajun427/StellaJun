from pydantic import BaseModel


class AgentEntity(BaseModel):
    """에이전트 페르소나: 화면에 보이는 이름·역할·성격과 인사말·맺음말. agent_id로 구분한다."""

    name: str
    role: str
    personality: str
    greeting: str
    closing: str
