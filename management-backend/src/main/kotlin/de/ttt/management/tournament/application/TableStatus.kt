package de.ttt.management.tournament.application

import de.ttt.management.tournament.domain.MatchState
import de.ttt.management.tournament.domain.SetResult
import de.ttt.management.tournament.domain.TTTable
import de.ttt.management.tournament.domain.TournamentMatch
import de.ttt.management.tournament.domain.TournamentPlayer
import de.ttt.management.tournament.domain.isSecondTableAllowed
import java.time.OffsetDateTime

/**
 * A Table with what is happening at it (GLOSSARY: Table status): the match being played there and the matches
 * waiting there, also as their second table. Every client shows a Table from this; none derives it.
 */
data class TableStatus(
    val id: Long,
    /** The table's number, as players see it; `null` only if mktt's table name is not a number. */
    val number: Int?,
    val isLocked: Boolean,
    /** "2.Tisch": the waiting matches are one group of at least four players and may wait at a second table. */
    val secondTableAllowed: Boolean,
    /** The match being played at the table (Started); `null` while none is. */
    val playing: TableMatch?,
    /** The matches waiting at the table (At Table), by discipline and match number. */
    val waiting: List<TableMatch>
)

/** Unlocked, nothing played and nothing waiting. */
fun TableStatus.isFree(): Boolean = !isLocked && playing == null && waiting.isEmpty()

/** A match as a Table shows it. */
data class TableMatch(
    val id: Long,
    /** The [MatchState] name: `OnTable` (waiting) or `Started` (being played). */
    val state: MatchState,
    /** `null` only for a match without a discipline in mktt. */
    val discipline: TableDiscipline?,
    /** The group; `null` for a knockout match. */
    val group: TableGroup?,
    /** The stage's name (Gruppenspiel, Finale, ...); `null` if mktt stores none. */
    val stage: String?,
    /** Side 1 and Side 2; a side not known yet has no players. */
    val sides: List<TableSide>,
    val sets: List<SetResult>,
    val setsWon: SetsWon,
    /** The Side (1 or 2) that has won three Sets; `null` while the match is undecided. */
    val winner: Int?,
    /** The match's Call: the highest call of its players, 0 before the first Call. */
    val callNumber: Int,
    /** The call a waiting request announces (2 or 3); 0 while none waits. */
    val requestedCallNumber: Int,
    val firstCallTime: OffsetDateTime?,
    /** When the match was assigned to the table, then when it was started there. */
    val startTime: OffsetDateTime?,
    /** The number of the other table a match waiting at two tables is at; `null` for a match at one table. */
    val otherTableNumber: Int?
)

data class TableDiscipline(val id: Long, val name: String)

data class TableGroup(val id: Long, val name: String)

data class TableSide(val players: List<TablePlayer>)

data class TablePlayer(
    val id: Long,
    val firstName: String,
    val lastName: String,
    /** The club's name; empty for a player without a club. */
    val club: String,
    /** How often the player has been called: 0 before the first Call, then 1 to 3. */
    val callNumber: Int,
    /** The player's next call is requested and waits for the caller. */
    val callRequested: Boolean
)

data class SetsWon(val player1: Int, val player2: Int)

/** The Table status of each of [tables], from the [matches] at them; the tables in order of their number. */
fun tableStatuses(tables: List<TTTable>, matches: List<TournamentMatch>): List<TableStatus> =
    tables.sortedWith(compareBy({ it.name.toIntOrNull() ?: Int.MAX_VALUE }, { it.id })).map { table ->
        val atTable = matches.filter { it.tableId == table.id || it.secondTableId == table.id }
        val waiting = atTable
            .filter { it.state == MatchState.OnTable }
            .sortedWith(compareBy({ it.typeId ?: Long.MAX_VALUE }, { it.nr ?: Int.MAX_VALUE }, { it.id }))
        TableStatus(
            id = table.id,
            number = table.name.toIntOrNull(),
            isLocked = table.isLocked,
            secondTableAllowed = isSecondTableAllowed(waiting),
            playing = atTable.firstOrNull { it.state == MatchState.Started }?.let { toTableMatch(it, table.id) },
            waiting = waiting.map { toTableMatch(it, table.id) }
        )
    }

private fun toTableMatch(match: TournamentMatch, tableId: Long): TableMatch {
    val sets = match.sets
    val setsWon = SetsWon(sets.count { it.pointsPlayer1 > it.pointsPlayer2 }, sets.count { it.pointsPlayer2 > it.pointsPlayer1 })
    return TableMatch(
        id = match.id,
        state = match.state,
        discipline = match.type?.let { TableDiscipline(it.id, it.name) },
        group = match.playGroup?.let { TableGroup(it.id, it.name) },
        stage = match.matchType?.name?.takeIf { it.isNotBlank() },
        sides = listOf(match.team1, match.team2).map { side -> TableSide(side.map { toTablePlayer(it, match) }) },
        sets = sets,
        setsWon = setsWon,
        winner = when (WINNING_SETS) {
            setsWon.player1 -> 1
            setsWon.player2 -> 2
            else -> null
        },
        callNumber = match.callNumber,
        requestedCallNumber = match.requestedCallNumber,
        firstCallTime = match.firstCallTime,
        startTime = match.startTime,
        otherTableNumber = when {
            match.secondTableId == null -> null
            match.tableId == tableId -> match.secondTableNumber
            else -> match.tableNumber
        }
    )
}

private fun toTablePlayer(player: TournamentPlayer, match: TournamentMatch): TablePlayer {
    val call = match.playerCalls.firstOrNull { it.playerId == player.id }
    return TablePlayer(
        id = player.id,
        firstName = player.firstName,
        lastName = player.lastName,
        club = player.club?.name.orEmpty(),
        callNumber = call?.callNumber ?: 0,
        callRequested = call?.requested ?: false
    )
}

/** A Match is won by the first Side to win three Sets. */
private const val WINNING_SETS = 3
