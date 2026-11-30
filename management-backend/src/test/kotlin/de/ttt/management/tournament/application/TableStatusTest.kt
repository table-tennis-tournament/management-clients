package de.ttt.management.tournament.application

import de.ttt.management.tournament.domain.MatchState
import de.ttt.management.tournament.domain.PlayerCall
import de.ttt.management.tournament.domain.SetResult
import de.ttt.management.tournament.domain.TTTable
import de.ttt.management.tournament.domain.TournamentClub
import de.ttt.management.tournament.domain.TournamentDiscipline
import de.ttt.management.tournament.domain.TournamentMatch
import de.ttt.management.tournament.domain.TournamentMatchType
import de.ttt.management.tournament.domain.TournamentPlayGroup
import de.ttt.management.tournament.domain.TournamentPlayer
import org.junit.jupiter.api.Test
import java.time.OffsetDateTime
import java.time.ZoneOffset
import kotlin.test.assertEquals

class TableStatusTest {

    private val now = OffsetDateTime.of(2026, 11, 30, 10, 0, 0, 0, ZoneOffset.ofHours(1))
    private val herren = TournamentDiscipline(1, "Herren")
    private val groupA = TournamentPlayGroup(1, "A")
    private val gruppenspiel = TournamentMatchType(1, "Gruppenspiel")
    private val anna = TournamentPlayer(1, "Anna", "Berg", club = TournamentClub(1, "TTC"))
    private val bernd = TournamentPlayer(2, "Bernd", "Kurz")
    private val carla = TournamentPlayer(3, "Carla", "Lang")
    private val dora = TournamentPlayer(4, "Dora", "Mai")

    private val table7 = TTTable(7, "7")
    private val table8 = TTTable(8, "8")

    private fun match(id: Long, side1: TournamentPlayer, side2: TournamentPlayer, nr: Int = id.toInt()) = TournamentMatch(
        id = id,
        team1 = listOf(side1),
        team2 = listOf(side2),
        type = herren,
        typeId = herren.id,
        playGroup = groupA,
        matchType = gruppenspiel,
        nr = nr
    )

    private fun player(player: TournamentPlayer, callNumber: Int = 0, callRequested: Boolean = false) =
        TablePlayer(player.id, player.firstName, player.lastName, player.club?.name.orEmpty(), callNumber, callRequested)

    private fun tableMatch(
        match: TournamentMatch,
        side1: TablePlayer,
        side2: TablePlayer,
        state: MatchState = MatchState.OnTable,
        otherTableNumber: Int? = null
    ) = TableMatch(
        id = match.id,
        state = state,
        discipline = TableDiscipline(1, "Herren"),
        group = TableGroup(1, "A"),
        stage = "Gruppenspiel",
        sides = listOf(TableSide(listOf(side1)), TableSide(listOf(side2))),
        sets = match.sets,
        setsWon = SetsWon(match.sets.count { it.pointsPlayer1 > it.pointsPlayer2 }, match.sets.count { it.pointsPlayer2 > it.pointsPlayer1 }),
        winner = null,
        callNumber = match.callNumber,
        requestedCallNumber = match.requestedCallNumber,
        firstCallTime = match.firstCallTime,
        startTime = match.startTime,
        otherTableNumber = otherTableNumber
    )

    @Test
    fun `a free table has nothing playing and nothing waiting`() {
        assertEquals(
            listOf(TableStatus(7, 7, isLocked = false, secondTableAllowed = false, playing = null, waiting = emptyList())),
            tableStatuses(listOf(table7), emptyList())
        )
    }

    @Test
    fun `the match being played and the waiting matches by match number, with the players' calls`() {
        val playing = match(1, anna, bernd).apply { assign(7, now); start(now = now); enterResult(listOf(SetResult(11, 5))) }
        val later = match(3, carla, dora, nr = 9).apply { assign(7, now) }
        val next = match(2, anna, carla, nr = 4).apply { assign(7, now); call(now); requestCall(listOf(3L)) }

        assertEquals(
            listOf(
                TableStatus(
                    id = 7, number = 7, isLocked = false, secondTableAllowed = false, // three players only
                    playing = tableMatch(playing, player(anna), player(bernd), state = MatchState.Started),
                    waiting = listOf(
                        tableMatch(next, player(anna, 1), player(carla, 1, callRequested = true)),
                        tableMatch(later, player(carla), player(dora))
                    )
                )
            ),
            tableStatuses(listOf(table7), listOf(playing, later, next))
        )
    }

    @Test
    fun `a decided match names its winner`() {
        val playing = match(1, anna, bernd).apply {
            assign(7, now); start(now = now); enterResult(listOf(SetResult(5, 11), SetResult(11, 9), SetResult(4, 11), SetResult(7, 11)))
        }
        val status = tableStatuses(listOf(table7), listOf(playing)).single().playing!!

        assertEquals(SetsWon(1, 3), status.setsWon)
        assertEquals(2, status.winner)
    }

    @Test
    fun `a match at two tables waits at both and names the other table`() {
        val atTwo = match(1, anna, bernd).apply { assign(7, now); assignSecondTable(8); tableNumber = 7; secondTableNumber = 8 }

        val statuses = tableStatuses(listOf(table8, table7), listOf(atTwo))

        assertEquals(listOf(7, 8), statuses.map { it.number })
        assertEquals(listOf(8, 7), statuses.map { it.waiting.single().otherTableNumber })
        assertEquals(listOf(false, false), statuses.map { it.secondTableAllowed })
    }

    @Test
    fun `only an unlocked table with nothing playing or waiting is free`() {
        val waiting = match(1, anna, bernd).apply { assign(7, now) }
        val statuses = tableStatuses(listOf(table7, table8, TTTable(9, "9", isLocked = true)), listOf(waiting))

        assertEquals(listOf(false, true, false), statuses.map { it.isFree() })
    }
}
