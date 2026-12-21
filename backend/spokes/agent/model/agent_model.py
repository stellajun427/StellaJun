from pydantic import BaseModel, Field, field_validator


class AgentModel(BaseModel):
    """에이전트 페르소나: 화면에 보이는 이름·역할·성격과 인사말·맺음말."""

    name: str = Field(max_length=30)
    role: str = Field(max_length=30)
    personality: str = Field(max_length=300)
    greeting: str = Field(max_length=300)
    closing: str = Field(max_length=300)

    @field_validator("name", "role", "personality", "greeting", "closing")
    @classmethod
    def check_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("빈 칸 없이 입력해 주세요.")
        return value
