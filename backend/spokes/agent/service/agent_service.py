import json
import os
from pathlib import Path
from threading import Lock

from ..model.agent_model import AgentModel

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
PERSONA_FILE = DATA_DIR / "personas.json"
_write_lock = Lock()


class AgentService:
    def __init__(self, persona_file: Path | None = None):
        self.persona_file = persona_file or PERSONA_FILE

    def _load(self) -> dict[str, dict[str, str]]:
        return json.loads(self.persona_file.read_text(encoding="utf-8"))

    def get_persona(self, agent_id: str) -> AgentModel:
        personas = self._load()
        if agent_id not in personas:
            raise KeyError(agent_id)
        return AgentModel(**personas[agent_id])

    def save_persona(self, agent_id: str, persona: AgentModel) -> AgentModel:
        with _write_lock:
            personas = self._load()
            if agent_id not in personas:
                raise KeyError(agent_id)
            personas[agent_id] = persona.model_dump()
            temp_file = self.persona_file.with_suffix(".tmp")
            temp_file.write_text(json.dumps(personas, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
            os.replace(temp_file, self.persona_file)
        return persona
