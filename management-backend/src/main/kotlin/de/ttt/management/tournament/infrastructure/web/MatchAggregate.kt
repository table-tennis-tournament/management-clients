package de.ttt.management.tournament.infrastructure.web

import java.time.OffsetDateTime

/** The matches at one table the caller announces a Call for. */
data class MatchAggregate(
    /** The knockout stage and the group, e.g. "Finale" or "Gruppe 3"; empty if the match has neither. */
    val name: String,
    /** When the first match was assigned to its table. */
    val startTime: OffsetDateTime?,
    /** The Call to announce: 1 for the first Call, 2 or 3 for a requested Second or Third call. */
    val callNumber: Int,
    /** When the first Call was announced; `null` before it. */
    val firstCallTime: OffsetDateTime?,
    /** The number of the table the matches are at, as players see it (not its id); empty if it has none. */
    val tableNumbers: List<Long>,
    /** `null` only for a match without a discipline in mktt. */
    val discipline: DisciplineDto?,
    /** The players the Call names: all for the first Call, the missing ones for a Second or Third call. */
    val players: List<PlayerDto>,
    val matches: List<CallerMatchDto>
)

data class DisciplineDto(
    val id: Long,
    val name: String,
    val kind: Int,
    val active: Boolean
)

data class PlayerDto(
    val id: Long,
    val firstName: String,
    val lastName: String,
    /** `null` for a player without a TTR. */
    val ttr: Int?
)

data class CallerMatchDto(
    val id: Long,
    val startTime: OffsetDateTime?,
    val team1: List<PlayerDto>,
    val team2: List<PlayerDto>
)
