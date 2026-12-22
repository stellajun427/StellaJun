class AgentException(LookupError):
    """요청한 agent_id의 페르소나가 없다."""

    def __init__(self, agent_id: str):
        super().__init__(agent_id)
        self.agent_id = agent_id
