from __future__ import annotations

from dataclasses import dataclass

from gift_genie.application.dto.delete_draw_command import DeleteDrawCommand
from gift_genie.application.errors import (
    CannotDeleteFinalizedDrawError,
    DrawNotFoundError,
)

from gift_genie.domain.interfaces.repositories import DrawRepository, GroupRepository


@dataclass(slots=True)
class DeleteDrawUseCase:
    draw_repository: DrawRepository
    group_repository: GroupRepository

    async def execute(self, command: DeleteDrawCommand) -> None:
        draw = await self.draw_repository.get_by_group_and_id(command.group_id, command.draw_id)
        if draw is None:
            raise DrawNotFoundError()

        if await self.group_repository.get_by_id(command.group_id) is None:
            raise DrawNotFoundError()

        # Validate draw can be deleted (must be pending)
        if not draw.can_be_deleted():
            raise CannotDeleteFinalizedDrawError()

        # Delete the draw (cascades to assignments)
        await self.draw_repository.delete(command.draw_id)
