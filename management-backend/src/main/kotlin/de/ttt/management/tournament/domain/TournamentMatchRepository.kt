package de.ttt.management.tournament.domain
import java.util.*

/**
 * Loads matches by a few coarse criteria; which of them are open, over, playable or waiting for a call the
 * [TournamentMatch] decides.
 */
interface TournamentMatchRepository {
    fun findAll(): List<TournamentMatch>
    fun findById(id: Long): Optional<TournamentMatch>
    fun findByTypeId(typeId: Long): List<TournamentMatch>

    /** The matches at a table (also those at a second table), ordered by table id and match id. */
    fun findAtTables(): List<TournamentMatch>

    /** The matches in which one of [playerIds] plays, alone or in a double, ordered by match id. */
    fun findByPlayers(playerIds: Collection<Long>): List<TournamentMatch>

    /**
     * Persists the lifecycle state the match holds (table, playing/played flags, walkover,
     * queue flag, start time, winner, result and the calls). Returns the number of updated
     * match rows, `0` if the match does not exist.
     */
    fun save(match: TournamentMatch): Int
    /**
     * Writes the two Sides (`matc_play1_id`, `matc_play2_id`) of a knockout match a winner moved on into.
     * Returns the number of updated rows, `0` if the match does not exist.
     */
    fun saveSides(match: TournamentMatch): Int
    fun deleteById(id: Long): Int
    fun deleteByTypeId(typeId: Long): Int
}
