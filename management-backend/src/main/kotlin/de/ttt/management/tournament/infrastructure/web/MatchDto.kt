package de.ttt.management.tournament.infrastructure.web

import de.ttt.management.tournament.domain.MatchState
import de.ttt.management.tournament.domain.SetResult
import de.ttt.management.tournament.domain.TournamentClub
import de.ttt.management.tournament.domain.TournamentMatch
import de.ttt.management.tournament.domain.TournamentPlayer
import java.time.OffsetDateTime

/**
 * A match as the `/match` endpoints send it. An allow-list: a property of [TournamentMatch] reaches the clients only
 * once it is added here. What is at a Table the clients read from the Table status instead.
 */
data class MatchDto(
    val id: Long,
    /** The lifecycle state; clients ask `@ttt/shared/match-state` about it. */
    val state: MatchState,
    /** The match's Call: the highest call of its players, 0 before the first Call. */
    val callNumber: Int,
    /** When the first Call was announced; `null` before it. */
    val firstCallTime: OffsetDateTime?,
    /** When the match was assigned to its table, then when it was started there. */
    val startTime: OffsetDateTime?,
    /** The players of Side 1 and Side 2; empty for a Side not known yet. */
    val team1: List<MatchPlayerDto>,
    val team2: List<MatchPlayerDto>,
    /** The ids of the Sides, as a group's standings name them (`sideId`); `null` for a Side not known yet. */
    val side1Id: Long?,
    val side2Id: Long?,
    /** `null` only for a match without a discipline in mktt. */
    val type: DisciplineDto?,
    /** The group; `null` for a knockout match. */
    val playGroup: NamedDto?,
    /** The knockout stage (Finale, Halbfinale, ...); `null` for a group match. */
    val matchType: NamedDto?,
    /** The Sets won, e.g. `3 : 1`; `null` without a result. */
    val result: String?,
    val sets: List<SetResult>,
    /** The table the match is at; `null` while it is at none. */
    val tableId: Long?,
    /** The number of that table, as players see it. */
    val tableNumber: Int?,
    /** Both Sides are known and none of the players is at a table in another match. */
    val isPlayable: Boolean
) {
    companion object {
        fun of(match: TournamentMatch) = MatchDto(
            id = match.id,
            state = match.state,
            callNumber = match.callNumber,
            firstCallTime = match.firstCallTime,
            startTime = match.startTime,
            team1 = match.team1.map(MatchPlayerDto::of),
            team2 = match.team2.map(MatchPlayerDto::of),
            side1Id = match.side1Id,
            side2Id = match.side2Id,
            type = match.type?.let { DisciplineDto(it.id, it.name, it.kind, it.active) },
            playGroup = match.playGroup?.let { NamedDto(it.id, it.name) },
            matchType = match.matchType?.let { NamedDto(it.id, it.name) },
            result = match.result,
            sets = match.sets,
            tableId = match.tableId,
            tableNumber = match.tableNumber,
            isPlayable = match.isPlayable
        )
    }
}

/** A player of a match Side. */
data class MatchPlayerDto(
    val id: Long,
    val firstName: String,
    val lastName: String,
    /** `null` for a player without a TTR. */
    val ttr: Int?,
    /** `null` for a player without a club. */
    val club: TournamentClub?,
    /** The disciplines the player is still in, by id. */
    val types: List<Long>
) {
    companion object {
        fun of(player: TournamentPlayer) =
            MatchPlayerDto(player.id, player.firstName, player.lastName, player.ttr, player.club, player.types)
    }
}

/** A group or a knockout stage. */
data class NamedDto(
    val id: Long,
    /** Empty when mktt stores none. */
    val name: String
)
