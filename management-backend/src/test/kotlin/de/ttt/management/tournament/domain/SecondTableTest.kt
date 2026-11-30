package de.ttt.management.tournament.domain

import org.junit.jupiter.api.Test
import java.time.OffsetDateTime
import java.time.ZoneOffset
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SecondTableTest {

    private val now = OffsetDateTime.of(2026, 11, 30, 10, 0, 0, 0, ZoneOffset.ofHours(1))
    private val groupA = TournamentPlayGroup(1, "A")

    private fun waiting(id: Long, player1: Long, player2: Long, group: TournamentPlayGroup? = groupA) = TournamentMatch(
        id = id,
        team1 = listOf(TournamentPlayer(player1)),
        team2 = listOf(TournamentPlayer(player2)),
        playGroup = group
    ).apply { assign(tableId = 7, now = now) }

    @Test
    fun `a group of four players waiting with two matches may get a second table`() {
        assertTrue(isSecondTableAllowed(listOf(waiting(1, 1, 2), waiting(2, 3, 4))))
    }

    @Test
    fun `fewer than four players stay at one table`() {
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2), waiting(2, 1, 3))))
    }

    @Test
    fun `a single waiting match stays at one table`() {
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2))))
        assertFalse(isSecondTableAllowed(emptyList()))
    }

    @Test
    fun `matches of different groups or without a group stay at one table`() {
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2), waiting(2, 3, 4, TournamentPlayGroup(2, "B")))))
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2, null), waiting(2, 3, 4, null))))
    }

    @Test
    fun `matches that already wait at two tables get no further one`() {
        val atTwo = waiting(2, 3, 4).apply { assignSecondTable(8) }
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2), atTwo)))
    }

    @Test
    fun `only waiting matches count`() {
        val started = waiting(2, 3, 4).apply { start(now = now) }
        assertFalse(isSecondTableAllowed(listOf(waiting(1, 1, 2), started)))
    }
}
