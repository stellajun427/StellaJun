import json
import os
from pathlib import Path
from threading import Lock

from ....domain.entities.agent_entity import AgentEntity
from ....domain.exceptions.agent_exception import AgentException
from ....use_cases.ports.output.agent_repository_port import AgentRepositoryPort

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
PERSONA_FILE = DATA_DIR / "personas.json"
_write_lock = Lock()


class JsonAgentRepository(AgentRepositoryPort):
    """data/personas.json에 페르소나를 저장한다. 쓰기는 임시 파일에 쓴 뒤 바꿔치기한다."""

    def __init__(self, persona_file: Path | None = None):
        self._persona_file = persona_file

    @property
    def persona_file(self) -> Path:
        # 기본 경로는 호출할 때 읽는다 (테스트에서 PERSONA_FILE을 바꿔 끼울 수 있게).
        return self._persona_file or PERSONA_FILE

    def _load(self) -> dict[str, dict[str, str]]:
        return json.loads(self.persona_file.read_text(encoding="utf-8"))

    def find(self, agent_id: str) -> AgentEntity | None:
        personas = self._load()
        return AgentEntity(**personas[agent_id]) if agent_id in personas else None

    def update(self, agent_id: str, persona: AgentEntity) -> None:
        with _write_lock:
            personas = self._load()
            if agent_id not in personas:
                raise AgentException(agent_id)
            personas[agent_id] = persona.model_dump()
            temp_file = self.persona_file.with_suffix(".tmp")
            temp_file.write_text(json.dumps(personas, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
            os.replace(temp_file, self.persona_file)
