package de.ttt.management.tournament.domain

/** A group with at least this many players may play its matches on a second table ("2.Tisch"). */
const val SECOND_TABLE_MIN_PLAYERS = 4

/**
 * Whether the matches waiting at a table ([waiting], At Table) may wait at a second table as well: they are at
 * least two matches of one group of at least [SECOND_TABLE_MIN_PLAYERS] players, and none of them waits at two
 * tables already.
 */
fun isSecondTableAllowed(waiting: List<TournamentMatch>): Boolean {
    if (waiting.size < 2 || waiting.any { it.secondTableId != null || it.state != MatchState.OnTable }) return false
    val groupId = waiting.first().playGroup?.id ?: return false
    if (waiting.any { it.playGroup?.id != groupId }) return false
    return waiting.flatMap { it.team1 + it.team2 }.map { it.id }.toSet().size >= SECOND_TABLE_MIN_PLAYERS
}
