package de.ttt.management.tournament.infrastructure.database

import de.ttt.management.DatabaseHelper
import de.ttt.management.DatabaseHelperConfiguration
import de.ttt.management.DeterministicTestConfiguration
import de.ttt.management.DeterministicTestConfiguration.Companion.NOW
import de.ttt.management.tournament.domain.SetResult
import de.ttt.management.tournament.domain.TournamentMatch
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.context.annotation.Import
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.context.ActiveProfiles
import java.sql.Timestamp
import kotlin.test.assertEquals

/** The test clock's time with its offset, as the service passes it. */
private val NOW_WITH_OFFSET = NOW.atZone(DeterministicTestConfiguration.ZONE).toOffsetDateTime()

/**
 * Compares whole database rows: the `matches` row against its state before the save plus the columns
 * the save is expected to change, so a write to any other (mktt-owned) column breaks the test.
 */
@SpringBootTest
@ActiveProfiles("test") // Uses H2
@Import(DatabaseHelperConfiguration::class)
class JdbcTournamentMatchRepositoryIT {

    @Autowired
    private lateinit var repository: JdbcTournamentMatchRepository

    @Autowired
    private lateinit var jdbcTemplate: JdbcTemplate

    @Autowired
    private lateinit var db: DatabaseHelper

    private val matchId = 1L

    private lateinit var openRow: Map<String, Any?>

    @BeforeEach
    fun setup() {
        db.clean()
        db.insertSingleOpenMatch()
        openRow = matchRow()
    }

    private fun load(): TournamentMatch = repository.findById(matchId).orElseThrow()

    private fun matchRow(): Map<String, Any?> =
        jdbcTemplate.queryForMap("SELECT * FROM matches WHERE matc_id = ?", matchId).mapKeys { it.key.lowercase() }

    private fun matchTableRows(): List<Map<String, Any?>> =
        jdbcTemplate.queryForList("SELECT * FROM mgmt_matchtable ORDER BY id")
            .map { row -> row.mapKeys { it.key.lowercase() } }

    /** The rows of both call tables, `mgmt_match_call` first. */
    private fun callStateRows(): List<Map<String, Any?>> =
        (jdbcTemplate.queryForList("SELECT * FROM mgmt_match_call ORDER BY matc_id") +
            jdbcTemplate.queryForList("SELECT * FROM mgmt_player_call ORDER BY matc_id, play_id"))
            .map { row -> row.mapKeys { it.key.lowercase() } }

    private fun uuid(n: Int) = "00000000-0000-0000-0000-%012d".format(n)

    @Test
    fun `persists an assignment, a call and the table history`() {
        val match = load()
        match.assign(3L, now = NOW_WITH_OFFSET)
        match.call(NOW.atZone(DeterministicTestConfiguration.ZONE).toOffsetDateTime())
        match.requestCall(listOf(2L))
        assertEquals(1, repository.save(match))

        assertEquals(
            openRow + mapOf<String, Any?>("matc_tabl_id" to 3, "matc_starttime" to Timestamp.valueOf(NOW)),
            matchRow()
        )
        assertEquals(listOf(mapOf<String, Any?>("id" to uuid(1), "tableid" to 3, "matchid" to 1, "timestamp" to Timestamp.valueOf(NOW))), matchTableRows())
        assertEquals(
            listOf(
                mapOf<String, Any?>("matc_id" to 1L, "first_call_time" to Timestamp.valueOf(NOW)),
                mapOf<String, Any?>("matc_id" to 1L, "play_id" to 1L, "call_number" to 1, "requested" to 0),
                mapOf<String, Any?>("matc_id" to 1L, "play_id" to 2L, "call_number" to 1, "requested" to 1)
            ),
            callStateRows()
        )
        assertEquals(load().playerCalls, match.playerCalls)
        assertEquals(NOW.atZone(DeterministicTestConfiguration.ZONE).toOffsetDateTime(), load().firstCallTime)
    }

    @Test
    fun `moving a match to another table replaces its table history row`() {
        val match = load()
        match.assign(3L, now = NOW_WITH_OFFSET)
        repository.save(match)
        match.start(5L, now = NOW_WITH_OFFSET)
        repository.save(match)

        assertEquals(
            openRow + mapOf<String, Any?>("matc_tabl_id" to 5, "matc_isplaying" to 1, "matc_starttime" to Timestamp.valueOf(NOW)),
            matchRow()
        )
        assertEquals(listOf(mapOf<String, Any?>("id" to uuid(2), "tableid" to 5, "matchid" to 1, "timestamp" to Timestamp.valueOf(NOW))), matchTableRows())
        assertEquals(emptyList(), callStateRows())
    }

    @Test
    fun `taking a match back clears the table, the call state and the table history`() {
        val match = load()
        match.assign(3L, now = NOW_WITH_OFFSET)
        match.call(NOW.atZone(DeterministicTestConfiguration.ZONE).toOffsetDateTime())
        repository.save(match)

        match.takeBack()
        repository.save(match)

        // back to the open row: the start time of the assignment is cleared too
        assertEquals(openRow, matchRow())
        assertEquals(emptyList(), matchTableRows())
        assertEquals(emptyList(), callStateRows())
    }

    @Test
    fun `completing a match persists the result and leaves mktt-owned columns untouched`() {
        val match = load()
        match.start(3L, now = NOW_WITH_OFFSET)
        match.complete(listOf(SetResult(11, 5), SetResult(11, 7), SetResult(11, 3)))
        repository.save(match)

        assertEquals(
            openRow + mapOf<String, Any?>(
                "matc_played" to 1,
                "matc_starttime" to Timestamp.valueOf(NOW),
                "matc_winner_id" to 1,
                "matc_result" to "3 : 0",
                "matc_resultraw" to "11=5,11=7,11=3",
                "matc_sets1" to 3,
                "matc_sets2" to 0,
                "matc_balls1" to 33,
                "matc_balls2" to 15
            ),
            matchRow()
        )
        assertEquals(emptyList(), matchTableRows())
        assertEquals(emptyList(), callStateRows())
    }

    @Test
    fun `saving an unknown match updates nothing`() {
        assertEquals(0, repository.save(TournamentMatch(id = -1L)))
        assertEquals(openRow, matchRow())
        assertEquals(emptyList(), matchTableRows())
        assertEquals(emptyList(), callStateRows())
    }

    /** The matches [ids] as [JdbcTournamentMatchRepository.findById] loads them, one by one. */
    private fun loadEach(vararg ids: Long): List<TournamentMatch> = ids.map { repository.findById(it).orElseThrow() }

    /** Players 3 to 6, so every Side below has names. */
    private fun insertMorePlayers() = (3L..6L).forEach { db.insertPlayer(it, "First$it", "Last$it") }

    @Test
    fun `loads the matches at a table, by table and match id, each once with its second table`() {
        insertMorePlayers()
        db.insertTables(2L..4L)
        db.insertMatch(2, 3, 4, disciplineId = 1, tableId = 3)
        db.insertMatch(3, 1, 3, disciplineId = 1, tableId = 2)
        db.insertMatch(4, 5, 6, disciplineId = 1, tableId = 3)
        repository.save(repository.findById(2).orElseThrow().apply { assignSecondTable(4L) })

        val atTables = repository.findAtTables()

        assertThat(atTables).usingRecursiveComparison().isEqualTo(loadEach(3, 2, 4))
        assertEquals(listOf(listOf(2L), listOf(3L, 4L), listOf(3L)), atTables.map { it.tableIds })
        // each blocks its own players, as findById tells against every match at a table
        assertEquals(listOf(false, false, false), atTables.map { it.isPlayable })
    }

    @Test
    fun `loads no matches at a table while none is at one`() {
        assertEquals(emptyList(), repository.findAtTables())
    }

    @Test
    fun `loads the matches of players, alone or in a double, by match id`() {
        insertMorePlayers()
        db.insertDiscipline(2, "Herren", kind = 2)
        db.insertDouble(1, 1, 3, disciplineId = 2)
        db.insertDouble(2, 5, 6, disciplineId = 2)
        db.insertMatch(2, 3, 4, disciplineId = 1)
        db.insertMatch(3, 4, 5, disciplineId = 1)
        db.insertMatch(4, 100002, 100001, disciplineId = 2)

        val matches = repository.findByPlayers(listOf(3L))

        assertThat(matches).usingRecursiveComparison().isEqualTo(loadEach(2, 4))
        assertEquals(listOf(listOf(3L, 4L), listOf(5L, 6L, 1L, 3L)), matches.map { it.playerIds })
    }

    @Test
    fun `loads the matches of several players, each match once`() {
        insertMorePlayers()
        db.insertMatch(2, 3, 4, disciplineId = 1)

        assertThat(repository.findByPlayers(listOf(1L, 2L, 3L))).usingRecursiveComparison().isEqualTo(loadEach(1, 2))
    }

    @Test
    fun `loads no matches for no players`() {
        assertEquals(emptyList(), repository.findByPlayers(emptyList()))
    }
}
