package de.ttt.management.tournament

import de.ttt.management.Api
import de.ttt.management.DatabaseHelper
import de.ttt.management.ResourceTestConfiguration
import de.ttt.management.Scenarios
import de.ttt.management.TestState
import de.ttt.management.expectExactJson
import de.ttt.management.expectJson
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.context.annotation.Import
import org.springframework.test.context.ActiveProfiles

/** `/api/v2/tables`: the Table status of the tables, all, of one table manager or the free ones. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureRestTestClient
@ActiveProfiles("test")
@Import(ResourceTestConfiguration::class)
class TablesResourceIT {

    @Autowired
    private lateinit var api: Api

    @Autowired
    private lateinit var testState: TestState

    @Autowired
    private lateinit var scenarios: Scenarios

    @Autowired
    private lateinit var db: DatabaseHelper

    @BeforeEach
    fun resetState() = testState.reset()

    @Nested
    inner class `tables with matches in every state` {

        @BeforeEach
        fun setup() = scenarios.givenMatchesInEveryState()

        @Test
        fun `every table with the match being played and the waiting matches, their players, calls and clubs`() {
            api.get("/tables").expectStatus().isOk.expectJson("tables/in-every-state/all")
        }

        @Test
        fun `the tables of table manager 1`() {
            api.get("/tables?table_manager=1").expectStatus().isOk.expectJson("tables/in-every-state/manager-1")
        }

        @Test
        fun `only the table where nothing is played or waiting is free`() {
            api.get("/tables?free=true").expectStatus().isOk.expectJson("tables/in-every-state/free")
        }

        @Test
        fun `the match being played shows its sets, the Sets won and the winner`() {
            api.post("/match/updateResult/6", listOf(listOf(11, 5), listOf(11, 7), listOf(11, 3))).expectStatus().isOk
            api.get("/tables?table_manager=1").expectStatus().isOk.expectJson("tables/in-every-state/manager-1-decided")
        }
    }

    @Nested
    inner class `twelve tables` {

        @BeforeEach
        fun setup() = scenarios.givenTwelveTables()

        @Test
        fun `the tables of table manager 1`() {
            api.get("/tables?table_manager=1").expectStatus().isOk.expectJson("tables/manager-1")
        }

        @Test
        fun `every table`() {
            api.get("/tables").expectStatus().isOk.expectJson("tables/all")
        }

        @Test
        fun `the free tables`() {
            api.get("/tables?free=true").expectStatus().isOk.expectJson("tables/free")
        }

        @Test
        fun `a locked table is not free`() {
            api.post("/table/1/lock").expectStatus().isOk
            api.get("/tables?free=true").expectStatus().isOk.expectJson("tables/free-table-1-locked")
        }

        @Test
        fun `the free tables of table manager 1`() {
            api.get("/tables?table_manager=1&free=true").expectStatus().isOk.expectJson("tables/manager-1-free")
        }

        @Test
        fun `only the tables of table manager 2`() {
            api.get("/tables?table_manager=2").expectStatus().isOk.expectJson("tables/manager-2")
        }

        @Test
        fun `an unknown table manager has no tables`() {
            api.get("/tables?table_manager=99").expectStatus().isOk.expectExactJson("[]")
        }
    }

    @Nested
    inner class `a group of four on two tables` {

        /** Group A of discipline 1 (players 1 to 4) waits at table 2 with three matches; table 3 is free. */
        @BeforeEach
        fun setup() {
            scenarios.givenTwelveTables()
            db.insertGroup(1, "A", disciplineId = 1)
            db.insertPlayer(3, "Jim", "Poe")
            db.insertPlayer(4, "Joe", "Moe")
            db.insertMatch(2, 3, 4, disciplineId = 1, groupId = 1, nr = 2)
            db.insertMatch(3, 1, 3, disciplineId = 1, groupId = 1, nr = 1)
            db.jdbc.update("UPDATE matches SET matc_grou_id = 1, matc_nr = 3 WHERE matc_id = 1")
            api.post("/match/matchtotable/2", listOf(2, 3)).expectStatus().isOk
        }

        @Test
        fun `the waiting group may get a second table, in the order of the match numbers`() {
            api.get("/tables?table_manager=1").expectStatus().isOk.expectJson("tables/manager-1-group-of-four")
        }

        @Test
        fun `a match at two tables waits at both and names the other one`() {
            api.post("/match/matchtosecondtable/3", listOf(1, 2, 3)).expectStatus().isOk
            api.get("/tables?table_manager=1").expectStatus().isOk.expectJson("tables/manager-1-second-table")
        }

        @Test
        fun `rejects a second table for fewer than four players`() {
            api.post("/match/takeBack", listOf(2)).expectStatus().isOk
            api.post("/match/matchtosecondtable/3", listOf(1, 3)).expectStatus().isBadRequest
            api.get("/tables?free=true").expectStatus().isOk.expectJson("tables/free-group-of-three")
        }

        @Test
        fun `rejects a second table for matches waiting at different tables`() {
            api.post("/match/matchtotable/1", listOf(2)).expectStatus().isOk
            api.post("/match/matchtosecondtable/3", listOf(1, 2)).expectStatus().isBadRequest
        }
    }
}
