from dataclasses import dataclass


@dataclass
class NotifyDrawCommand:
    group_id: str
    draw_id: str
    requesting_user_id: str
    resend: bool = False
