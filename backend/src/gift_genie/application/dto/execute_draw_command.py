from dataclasses import dataclass


@dataclass
class ExecuteDrawCommand:
    group_id: str
    draw_id: str
    requesting_user_id: str
    seed: str | None = None
