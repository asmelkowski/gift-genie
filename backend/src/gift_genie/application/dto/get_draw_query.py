from dataclasses import dataclass


@dataclass
class GetDrawQuery:
    group_id: str
    draw_id: str
    requesting_user_id: str
