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

/** `/api/v2/match`: reading matches and every command on a match. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureRestTestClient
@ActiveProfiles("test")
@Import(ResourceTestConfiguration::class)
class MatchResourceIT {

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

    private val success = """{"success": true}"""

    private fun failure(message: String) = """{"success": false, "message": "$message"}"""

    private val threeNil = listOf(listOf(11, 5), listOf(11, 7), listOf(11, 3))

    @Test
    fun `names mktt left empty are sent as empty strings`() {
        db.insertDiscipline(1, null)
        db.insertMatchType(2, null)
        db.insertClub(1, null)
        db.insertPlayer(1, null, null, clubId = 1)
        db.insertPlayer(2, null, null)
        db.insertMatch(1, 1, 2, disciplineId = 1, matchTypeId = 2)
        api.get("/match/1").expectStatus().isOk.expectJson("match/without-names")
    }

    @Nested
    inner class `reading matches in every state` {

        @BeforeEach
        fun setup() = scenarios.givenMatchesInEveryState()

        @Test
        fun `all matches`() {
            api.get("/match/all").expectStatus().isOk.expectJson("match/all")
        }

        @Test
        fun `a doubles match by id`() {
            api.get("/match/4").expectStatus().isOk.expectJson("match/4")
        }

        @Test
        fun `an unknown match is not found`() {
            api.get("/match/9999").expectStatus().isNotFound.expectBody().isEmpty()
        }

        @Test
        fun `matches of a discipline`() {
            api.get("/match/typeid/2").expectStatus().isOk.expectJson("match/typeid-2")
        }

        @Test
        fun `an unknown discipline has no matches`() {
            api.get("/match/typeid/9999").expectStatus().isOk.expectExactJson("[]")
        }

        @Test
        fun `open matches`() {
            api.get("/match/open/all").expectStatus().isOk.expectJson("match/open-all")
        }

        @Test
        fun `open matches of a discipline`() {
            api.get("/match/open/typeid/2").expectStatus().isOk.expectJson("match/open-typeid-2")
        }

        @Test
        fun `played matches`() {
            api.get("/match/played/all").expectStatus().isOk.expectJson("match/played-all")
        }

        @Test
        fun `played matches of a discipline`() {
            api.get("/match/played/typeid/1").expectStatus().isOk.expectJson("match/played-typeid-1")
        }

        @Test
        fun `which match is on which table`() {
            api.get("/match/allmatchtable").expectStatus().isOk.expectJson("match/allmatchtable")
        }

        @Test
        fun `loadnew is kept for the legacy clients and does nothing`() {
            api.get("/match/loadnew").expectStatus().isOk.expectExactJson(success)
        }
    }

    @Nested
    inner class `commands on open matches` {

        @BeforeEach
        fun setup() = scenarios.givenOpenMatches()

        // --- start -------------------------------------------------------------------

        @Test
        fun `starts a match on a table`() {
            api.post("/match/start/1/1").expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-start")
        }

        @Test
        fun `rejects starting a match that is already playing`() {
            api.post("/match/start/1/2").expectStatus().isOk
            api.post("/match/start/1/2").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
        }

        @Test
        fun `rejects starting a completed match`() {
            api.post("/match/setResult/1", threeNil).expectStatus().isOk
            api.post("/match/start/1/1").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
            api.expectMatch(1, "after-set-result")
        }

        @Test
        fun `rejects starting a match on an unknown table`() {
            api.post("/match/start/1/9999").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects starting a match on a locked table`() {
            api.post("/table/1/lock").expectStatus().isOk
            api.post("/match/start/1/1").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects starting an unknown match`() {
            api.post("/match/start/9999/1").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
        }

        // --- undo start ----------------------------------------------------------------

        @Test
        fun `undoes the start of a match, which waits at its table again`() {
            api.post("/match/start/1/3").expectStatus().isOk
            api.post("/match/undoStart/1").expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-undo-start")
        }

        @Test
        fun `undoing the start keeps the calls`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/call", listOf(1)).expectStatus().isOk
            api.post("/match/start/1/1").expectStatus().isOk
            api.post("/match/undoStart/1").expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-undo-start-called")
        }

        @Test
        fun `rejects undoing the start once a Set has been entered`() {
            api.post("/match/start/1/3").expectStatus().isOk
            api.post("/match/updateResult/1", listOf(listOf(11, 5))).expectStatus().isOk
            api.post("/match/undoStart/1").expectStatus().isBadRequest
                .expectExactJson(failure("Could not undo the start of the match."))
            api.expectMatch(1, "after-undo-start-rejected")
        }

        @Test
        fun `rejects undoing the start of a match that is not started`() {
            api.post("/match/undoStart/1").expectStatus().isBadRequest
                .expectExactJson(failure("Could not undo the start of the match."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects undoing the start of an unknown match`() {
            api.post("/match/undoStart/9999").expectStatus().isBadRequest
                .expectExactJson(failure("Could not undo the start of the match."))
        }

        // --- take back -----------------------------------------------------------------

        @Test
        fun `the removed stop path is not found`() {
            api.post("/match/start/1/3").expectStatus().isOk
            api.post("/match/stop/1").expectStatus().isNotFound
        }

        @Test
        fun `the table manager's take back of a single match is gone`() {
            api.post("/match/start/1/3").expectStatus().isOk
            api.post("/match/takeBack/1").expectStatus().isNotFound
        }

        @Test
        fun `takes back several matches, also a called one`() {
            api.post("/match/start/1/1").expectStatus().isOk
            api.post("/match/call", listOf(1)).expectStatus().isOk
            api.post("/match/takeBack", listOf(1)).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-take-back")
        }

        @Test
        fun `taking back several matches with an unknown one takes back the others`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/takeBack", listOf(1, 9999)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not take back all matches."))
            api.expectMatch(1, "after-take-back")
        }

        // --- assign and remove -----------------------------------------------------------

        @Test
        fun `assigns a match to a table by its number`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-assign")
            api.get("/match/allmatchtable").expectStatus().isOk.expectExactJson("""[{"matchId": 1, "tableId": 1}]""")
        }

        @Test
        fun `a match names the number of its table, which differs from the id`() {
            db.insertTable(20, "21")
            api.post("/match/matchtotable/21", listOf(1)).expectStatus().isOk
            api.get("/match/1").expectStatus().isOk.expectBody()
                .jsonPath("$.tableId").isEqualTo(20)
                .jsonPath("$.tableNumber").isEqualTo(21)

            api.post("/match/takeBack", listOf(1)).expectStatus().isOk
            api.get("/match/1").expectStatus().isOk.expectBody()
                .jsonPath("$.tableId").isEmpty()
                .jsonPath("$.tableNumber").isEmpty()
        }

        @Test
        fun `rejects assigning to an unknown table`() {
            api.post("/match/matchtotable/99", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not assign all matches to table."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects assigning to a locked table`() {
            api.post("/table/1/lock").expectStatus().isOk
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not assign all matches to table."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects assigning a completed match`() {
            api.post("/match/setResult/1", threeNil).expectStatus().isOk
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not assign all matches to table."))
            api.expectMatch(1, "after-set-result")
        }

        // --- a group on two tables -----------------------------------------------------------

        @Test
        fun `puts waiting matches on a second table`() {
            api.post("/match/matchtotable/1", listOf(1, 2)).expectStatus().isOk
            api.post("/match/matchtosecondtable/2", listOf(1, 2)).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-assign-second-table")
            // the second table is in use
            api.get("/table/free").expectStatus().isOk.expectExactJson(
                """[{"id": 3, "number": 3, "isLocked": false, "matches": []}]"""
            )
        }

        @Test
        fun `rejects a second table for a match that waits at no table`() {
            api.post("/match/matchtosecondtable/2", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not assign all matches to the second table."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects an unknown second table`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/matchtosecondtable/99", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not assign all matches to the second table."))
            api.expectMatch(1, "after-assign")
        }

        @Test
        fun `a match at two tables is started at its second table and leaves the first`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/matchtosecondtable/2", listOf(1)).expectStatus().isOk

            api.post("/match/start/1/2").expectStatus().isOk.expectExactJson(success)

            api.expectMatch(1, "after-start-at-second-table")
            api.get("/table/free").expectStatus().isOk.expectExactJson(
                """[
                    {"id": 1, "number": 1, "isLocked": false, "matches": []},
                    {"id": 3, "number": 3, "isLocked": false, "matches": []}
                ]"""
            )
        }

        @Test
        fun `rejects starting a match at a table it is not at, while it waits at two`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/matchtosecondtable/2", listOf(1)).expectStatus().isOk

            api.post("/match/start/1/3").expectStatus().isBadRequest.expectExactJson(failure("Could not start match."))
            api.expectMatch(1, "after-assign-second-table-single")
        }

        @Test
        fun `takes a match off one of its two tables`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/matchtosecondtable/2", listOf(1)).expectStatus().isOk

            api.post("/match/remove/1", listOf(1)).expectStatus().isOk.expectExactJson(success)

            api.expectMatch(1, "after-remove-from-one-table")
        }

        @Test
        fun `rejects taking a match off its only table`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/remove/1", listOf(1)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not remove all matches from table."))
            api.expectMatch(1, "after-assign")
        }

        @Test
        fun `rejects removing an unknown match`() {
            api.post("/match/remove/1", listOf(9999)).expectStatus().isBadRequest
                .expectExactJson(failure("Could not remove all matches from table."))
        }

        // --- free and walkover ---------------------------------------------------------------

        @Test
        fun `frees a match, which waits for its result`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/free", listOf(1)).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-free")
        }

        @Test
        fun `the result of a freed match completes it`() {
            api.post("/match/free", listOf(1)).expectStatus().isOk
            api.post("/match/setResult/1", threeNil).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-set-result")
        }

        @Test
        fun `rejects freeing an unknown match`() {
            api.post("/match/free", listOf(9999)).expectStatus().isBadRequest.expectExactJson(failure("Could not free all matches."))
        }

        @Test
        fun `a result entered kampflos ends the match as a walkover won by the Side that was there`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/setResult/1?kampflos=true", listOf(listOf(0, 11), listOf(0, 11), listOf(0, 11))).expectStatus().isOk
                .expectExactJson(success)
            api.expectMatch(1, "after-kampflos")
        }

        @Test
        fun `rejects a kampflos result without a winner of three sets`() {
            api.post("/match/setResult/1?kampflos=true", listOf(listOf(11, 0))).expectStatus().isBadRequest
                .expectExactJson(failure("Could not set result."))
            api.expectMatch(1, "open")
        }

        // --- results -------------------------------------------------------------------

        @Test
        fun `completes a match with its result`() {
            api.post("/match/setResult/1", threeNil).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-set-result")
        }

        @Test
        fun `rejects a result without a winner of three sets`() {
            api.post("/match/setResult/1", listOf(listOf(11, 5), listOf(11, 7))).expectStatus().isBadRequest
                .expectExactJson(failure("Could not set result."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects a result with an invalid set`() {
            // 11:10 is no finished set: a set is won by two points
            api.post("/match/setResult/1", listOf(listOf(11, 10), listOf(11, 7), listOf(11, 3))).expectStatus().isBadRequest
                .expectExactJson(failure("Could not set result."))
            api.expectMatch(1, "open")
        }

        @Test
        fun `rejects a result for an unknown match`() {
            api.post("/match/setResult/9999", threeNil).expectStatus().isBadRequest.expectExactJson(failure("Could not set result."))
        }

        @Test
        fun `records an interim result and keeps the match running`() {
            api.post("/match/updateResult/1", listOf(listOf(11, 5), listOf(9, 11))).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-update-result")
        }

        @Test
        fun `rejects an interim result for an unknown match`() {
            api.post("/match/updateResult/9999", listOf(listOf(11, 5))).expectStatus().isBadRequest
                .expectExactJson(failure("Could not update result."))
        }

        // --- call ----------------------------------------------------------------------

        @Test
        fun `calls a match on a table`() {
            api.post("/match/matchtotable/1", listOf(1)).expectStatus().isOk
            api.post("/match/call", listOf(1)).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(1, "after-call")
        }

        @Test
        fun `rejects calling a completed match`() {
            api.post("/match/setResult/1", threeNil).expectStatus().isOk
            api.post("/match/call", listOf(1)).expectStatus().isBadRequest.expectExactJson(failure("Could not call all matches."))
        }

        // --- delete --------------------------------------------------------------------

        @Test
        fun `deletes a match`() {
            api.delete("/match/1").expectStatus().isOk.expectExactJson(success)
            api.get("/match/1").expectStatus().isNotFound
        }

        @Test
        fun `rejects deleting an unknown match`() {
            api.delete("/match/9999").expectStatus().isBadRequest.expectExactJson(failure("Match not found"))
        }

        @Test
        fun `deletes all matches of a discipline and keeps the others`() {
            api.delete("/match/type/1").expectStatus().isOk.expectExactJson(success)
            api.get("/match/typeid/1").expectStatus().isOk.expectExactJson("[]")
            api.get("/match/3").expectStatus().isOk
        }

        @Test
        fun `rejects deleting the matches of a discipline without matches`() {
            api.delete("/match/type/9999").expectStatus().isBadRequest
                .expectExactJson(failure("Type not found or matches not found for type"))
        }
    }

    @Nested
    inner class `the knockout winner moves on` {

        @BeforeEach
        fun setup() = scenarios.givenKnockoutBracket()

        private val nilThree = listOf(listOf(5, 11), listOf(7, 11), listOf(3, 11))

        @Test
        fun `the winner of an odd numbered match becomes Side 1 of the next match`() {
            api.post("/match/setResult/11", threeNil).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(13, "knockout-semifinal-side1-set")
        }

        @Test
        fun `the winner of an even numbered match becomes Side 2 of the next match`() {
            api.post("/match/setResult/11", threeNil).expectStatus().isOk
            api.post("/match/setResult/12", nilThree).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(13, "knockout-semifinal-both-sides-set")
        }

        @Test
        fun `a corrected result moves the corrected winner on, over the earlier one`() {
            api.post("/match/setResult/11", threeNil).expectStatus().isOk
            api.post("/match/setResult/11", nilThree).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(13, "knockout-semifinal-side1-corrected")
        }

        @Test
        fun `a winner moves on into a match that is already being played`() {
            api.post("/match/setResult/11", threeNil).expectStatus().isOk
            api.post("/match/setResult/12", nilThree).expectStatus().isOk
            api.post("/match/start/13/1").expectStatus().isOk
            api.post("/match/setResult/11", nilThree).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(13, "knockout-semifinal-started-side1-corrected")
        }

        @Test
        fun `a doubles winner moves on as its double`() {
            api.post("/match/setResult/21", nilThree).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(22, "knockout-doubles-final-side2-set")
        }

        @Test
        fun `an interim result moves nobody on`() {
            api.post("/match/updateResult/11", listOf(listOf(11, 5), listOf(11, 7))).expectStatus().isOk
            api.expectMatch(13, "knockout-semifinal-empty")
        }

        @Test
        fun `a walkover winner moves on`() {
            api.post("/match/setResult/12?kampflos=true", nilThree).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(13, "knockout-semifinal-side2-walkover-winner")
        }

        @Test
        fun `nothing moves on from the final`() {
            api.post("/match/setResult/14", threeNil).expectStatus().isOk.expectExactJson(success)
            api.get("/match/typeid/1").expectStatus().isOk.expectJson("match/knockout-after-final")
        }

        @Test
        fun `a missing next match leaves the result in place`() {
            api.delete("/match/13").expectStatus().isOk
            api.post("/match/setResult/11", threeNil).expectStatus().isOk.expectExactJson(success)
            api.expectMatch(11, "knockout-quarterfinal-completed")
        }
    }

    /**
     * `types` of every player: the disciplines the player is still in. Each player's expected disciplines:
     *
     * | player | disciplines | why |
     * |---|---|---|
     * | 1 | 1, 2, 4 | 1st of finished group A; in running group C; doubles team 1 has an open match |
     * | 2 | 1, 3 | 2nd of finished group A; open knockout match in 3 |
     * | 3 | 5 | 3rd of group A; lost the knockout match in 3 although 2nd of group D; registered for 5, which has no matches |
     * | 4 | 1, 3 | won group B, which sends one player on; open knockout match in 3 |
     * | 5 | 4 | 2nd of group B (one qualifier); registered for 1, which has matches; doubles team 1 |
     * | 6, 7 | 2, 4 | in running group C (7 has no open match of their own); doubles team 2 |
     */
    @Nested
    inner class `the disciplines a player is still in` {

        private val won = DatabaseHelper.MatchResult(sets1 = 3, sets2 = 0, balls1 = 33, balls2 = 15)

        @BeforeEach
        fun setup() {
            db.insertDiscipline(1, "Herren A")
            db.insertDiscipline(2, "Damen")
            db.insertDiscipline(3, "Jugend")
            db.insertDiscipline(4, "Herren A", kind = 2)
            db.insertDiscipline(5, "Senioren")
            (1L..7L).forEach { db.insertPlayer(it, "First$it", "Last$it") }

            // discipline 1: groups A (two go through) and B (one goes through), both finished
            db.insertGroup(1, "A", disciplineId = 1)
            db.insertGroup(2, "B", disciplineId = 1, qualifyingPlaces = "1")
            listOf(1L to 1, 2L to 2, 3L to 3).forEach { (player, place) -> db.insertPlayerPerGroup(player, player, groupId = 1, position = place) }
            listOf(4L to 1, 5L to 2).forEach { (player, place) -> db.insertPlayerPerGroup(player, player, groupId = 2, position = place) }
            db.insertMatch(1, 1, 2, disciplineId = 1, groupId = 1, result = won)
            db.insertMatch(2, 1, 3, disciplineId = 1, groupId = 1, result = won)
            db.insertMatch(3, 2, 3, disciplineId = 1, groupId = 1, result = won)
            db.insertMatch(4, 4, 5, disciplineId = 1, groupId = 2, result = won)
            db.insertRegistration(1, playerId = 5, disciplineId = 1)

            // discipline 2: group C is still being played
            db.insertGroup(3, "C", disciplineId = 2)
            listOf(6L, 7L, 1L).forEachIndexed { i, player -> db.insertPlayerPerGroup(10 + player, player, groupId = 3, position = i + 1) }
            db.insertMatch(5, 6, 7, disciplineId = 2, groupId = 3, result = won)
            db.insertMatch(6, 6, 1, disciplineId = 2, groupId = 3)
            db.insertMatch(7, 7, 1, disciplineId = 2, groupId = 3, result = won)

            // discipline 3: group D is finished and the knockout stage runs
            db.insertGroup(4, "D", disciplineId = 3)
            listOf(2L to 1, 3L to 2).forEach { (player, place) -> db.insertPlayerPerGroup(20 + player, player, groupId = 4, position = place) }
            db.insertMatch(8, 2, 3, disciplineId = 3, groupId = 4, result = won)
            db.insertMatch(9, 2, 3, disciplineId = 3, groupId = 999, result = won)
            db.insertMatch(10, 2, 4, disciplineId = 3, groupId = 999)

            // discipline 4: doubles knockout, team 1 (players 1, 5) against team 2 (players 6, 7)
            db.insertDouble(1, 1, 5, disciplineId = 4)
            db.insertDouble(2, 6, 7, disciplineId = 4)
            db.insertMatch(11, 100001, 100002, disciplineId = 4, groupId = 999)

            // discipline 5: no matches yet
            db.insertRegistration(2, playerId = 3, disciplineId = 5)
        }

        @Test
        fun `every player of every match carries the disciplines they are still in`() {
            api.get("/match/all").expectStatus().isOk.expectJson("match/disciplines-of-players")
        }
    }
}
