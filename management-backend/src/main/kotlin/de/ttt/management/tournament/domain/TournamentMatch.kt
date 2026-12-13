package de.ttt.management.tournament.domain
import java.time.OffsetDateTime
class TournamentMatch(
    var id: Long,
    var team1: List<TournamentPlayer> = emptyList(),
    var team2: List<TournamentPlayer> = emptyList(),
    /** The stored side ids (`matc_play1_id`, `matc_play2_id`): a player id, or `100000 + double id` for doubles. */
    var side1Id: Long? = null,
    var side2Id: Long? = null,
    /** The side id of the winning side, as mktt stores it in `matc_winner_id`. */
    var winnerSideId: Long? = null,
    var playGroup: TournamentPlayGroup? = null,
    var matchType: TournamentMatchType? = null,
    var result: String? = null,
    var resultRaw: String? = null,
    var sets1: Int? = null,
    var sets2: Int? = null,
    var balls1: Int? = null,
    var balls2: Int? = null,
    var isPlayed: Boolean = false,
    var isPlaying: Boolean = false,
    var isKampflos: Boolean = false,
    var waitingList: Boolean = false,
    /** The Calls of the match's players; empty until the first Call is announced. */
    var playerCalls: List<PlayerCall> = emptyList(),
    /**
     * When the first Call was announced: the players have been waited for since then. With its offset, so a
     * client in any time zone counts the minutes since.
     */
    var firstCallTime: OffsetDateTime? = null,
    var tableId: Long? = null,
    /**
     * The number of the table [tableId] names, as stored (the venue's table number, not the id). Read only: a
     * transition that changes the table clears it, the number is known again once the match is reloaded.
     */
    var tableNumber: Int? = null,
    /**
     * The second table of a match whose group plays on two tables. The match waits at both tables and is
     * started at one of them, which takes it off the other.
     */
    var secondTableId: Long? = null,
    /** The number of [secondTableId], as stored; read only like [tableNumber]. */
    var secondTableNumber: Int? = null,
    var typeId: Long? = null,
    var type: TournamentDiscipline? = null,
    /** The stored group id (`matc_grou_id`); [KNOCKOUT_GROUP_ID] marks the knockout stage. */
    var groupId: Long? = null,
    var nr: Int? = null,
    var roundNumber: Int? = null,
    /** When the match was assigned to its table, then when it was started there. */
    var startTime: OffsetDateTime? = null
) {

    /**
     * The first player of side A, kept as a convenience for singles-centric callers.
     */
    val player1: TournamentPlayer?
        get() = team1.firstOrNull()

    /**
     * The first player of side B, kept as a convenience for singles-centric callers.
     */
    val player2: TournamentPlayer?
        get() = team2.firstOrNull()

    /** The players of the winning side; empty while the match has no winner. */
    val winner: List<TournamentPlayer>
        get() = when (winnerSideId) {
            null -> emptyList()
            sideId(1) -> team1
            sideId(2) -> team2
            else -> emptyList()
        }

    /** The stored id of side [side] (1 or 2); a singles side without a stored id is its player. */
    private fun sideId(side: Int): Long? =
        if (side == 1) side1Id ?: team1.singleOrNull()?.id else side2Id ?: team2.singleOrNull()?.id

    /**
     * The per-set results, parsed from [resultRaw].
     */
    var sets: List<SetResult> = SetResult.fromResultRaw(resultRaw)

    val state: MatchState
        get() = when {
            isPlayed && isKampflos -> MatchState.Walkover
            isPlayed && winnerSideId != null -> MatchState.Completed
            isPlayed -> MatchState.Finished
            isPlaying -> MatchState.Started
            tableId != null -> MatchState.OnTable
            waitingList -> MatchState.InQueue
            else -> MatchState.Open
        }

    /**
     * The match's Call: the highest call of its players, 0 (not called yet), 1 (Called), 2 (Second call) or 3
     * (Third call). Serialized next to [state] so clients never derive it themselves.
     */
    val callNumber: Int
        get() = playerCalls.maxOfOrNull { it.callNumber } ?: 0

    /**
     * The call a waiting request of the table manager announces (2 or 3): the highest next call of the
     * requested players. 0 while no request waits, like [callNumber] before the first Call.
     */
    val requestedCallNumber: Int
        get() = playerCalls.filter { it.requested }.maxOfOrNull { it.callNumber + 1 } ?: 0

    /** The players of both Sides, a double as its two players. */
    val playerIds: List<Long>
        get() = (team1 + team2).map { it.id }.distinct()

    /** The tables the match is at: its table and, for a group on two tables, its second table. */
    val tableIds: List<Long>
        get() = listOfNotNull(tableId, secondTableId)

    /**
     * The call the caller announces next for this match: 1 for the first Call of a match at a table, the
     * [requestedCallNumber] once the table manager requested another, 0 while there is nothing to announce.
     */
    val callToAnnounce: Int
        get() = when {
            tableId == null || state.isOver -> 0
            firstCallTime == null -> 1
            else -> requestedCallNumber
        }

    /**
     * A match blocks other matches involving the same players when it is assigned to a table
     * or already being played.
     */
    val isBlocking: Boolean
        get() = tableId != null

    /**
     * Whether both sides are present and none of this match's players is currently
     * involved in a blocking match. Computed against the full match list and serialized
     * to the client as `isPlayable`.
     */
    var isPlayable: Boolean = false

    /**
     * A match is playable when both sides are present and none of its players is
     * currently involved in a blocking match.
     */
    fun isPlayableAgainst(allMatches: Collection<TournamentMatch>): Boolean {
        if (team1.isEmpty() || team2.isEmpty()) return false
        val ids = playerIds.toSet()
        return allMatches.none { m -> m.isBlocking && m.playerIds.any { it in ids } }
    }

    /**
     * Assigns the match to a table without starting it, transitioning it to [MatchState.OnTable].
     * Any previous call is cleared.
     */
    fun assign(tableId: Long, now: OffsetDateTime) {
        require(!isPlayed) { "A completed match cannot be assigned" }
        require(!isPlaying) { "A match that is already playing cannot be reassigned" }
        if (tableId != this.tableId) tableNumber = null
        this.tableId = tableId
        startTime = now
        isPlaying = false
        waitingList = false
        clearCalls()
    }

    /**
     * Starts the match on [tableId] (by default the table it is assigned to),
     * transitioning it to [MatchState.Started]. Every player has arrived at the table, so a call request still
     * waiting for the caller is withdrawn; the calls announced so far stay.
     */
    fun start(tableId: Long? = this.tableId, now: OffsetDateTime) {
        require(!isPlayed) { "A completed match cannot be started" }
        require(!isPlaying) { "A match that is already playing cannot be started again" }
        require(secondTableId == null || tableId == this.tableId || tableId == secondTableId) {
            "A match waiting at two tables is started at one of them"
        }
        if (tableId != null && tableId == secondTableId) {
            // started at its second table: it leaves the first one
            this.tableNumber = secondTableNumber
        } else if (tableId != this.tableId) {
            tableNumber = null
        }
        secondTableId = null
        secondTableNumber = null
        this.tableId = tableId
        startTime = now
        isPlaying = true
        waitingList = false
        playerCalls = playerCalls.map { it.copy(requested = false) }
    }

    /**
     * Undoes the start of the match (the table manager's "Zurück"), for example after the wrong match of a group
     * was started: it waits at the table it was started at again, [MatchState.OnTable], with its calls as they
     * were. Only a match without an entered Set can be undone; a second table it left on start stays left.
     */
    fun undoStart(now: OffsetDateTime) {
        require(state == MatchState.Started) { "Only a started match can be undone" }
        require(sets.isEmpty()) { "A match with an entered Set cannot be undone" }
        isPlaying = false
        startTime = now
        clearResult()
    }

    /**
     * Places the match in the queue (MatchList), transitioning it to [MatchState.InQueue].
     */
    fun queue() {
        require(!isPlayed) { "A completed match cannot be queued" }
        require(!isPlaying) { "A match that is already playing cannot be queued" }
        waitingList = true
    }

    /**
     * Removes the match from the queue, returning it to [MatchState.Open].
     */
    fun dequeue() {
        waitingList = false
    }

    /**
     * Announces the first Call of the match: every player is called once and the players are waited for from
     * [now] on. Calling a match again starts its calls over.
     */
    fun call(now: OffsetDateTime) {
        require(!isPlayed) { "A completed match cannot be called" }
        playerCalls = playerIds.map { PlayerCall(it, 1) }
        firstCallTime = now
    }

    /**
     * The table manager requests the next call of the players [requestedPlayerIds], who have not appeared at the
     * table; once the match is started they all have. It
     * waits for the caller to announce it ([announceRequestedCall]); only one request waits at a time.
     */
    fun requestCall(requestedPlayerIds: Collection<Long>) {
        require(state == MatchState.OnTable) { "Only the players of a match waiting at a table are called" }
        require(callNumber >= 1) { "The first Call is announced before players are called again" }
        require(requestedCallNumber == 0) { "A requested call waits to be announced" }
        require(requestedPlayerIds.isNotEmpty()) { "A call names the players who have not appeared" }
        require(requestedPlayerIds.all { id -> playerCalls.any { it.playerId == id } }) { "Only the match's players are called" }
        require(playerCalls.none { it.playerId in requestedPlayerIds && it.callNumber >= LAST_CALL_NUMBER }) {
            "The Third call is a player's last"
        }
        playerCalls = playerCalls.map { if (it.playerId in requestedPlayerIds) it.copy(requested = true) else it }
    }

    /** The caller announces the requested call: each requested player's call goes up by one. */
    fun announceRequestedCall() {
        require(requestedCallNumber != 0) { "No requested call waits to be announced" }
        playerCalls = playerCalls.map { if (it.requested) PlayerCall(it.playerId, it.callNumber + 1) else it }
    }

    private fun clearCalls() {
        playerCalls = emptyList()
        firstCallTime = null
    }

    /**
     * The number of the knockout match this match's winner moves on to, or `null` for a group match and for
     * the final. mktt numbers a knockout match `round * 1000 + position`; the winners of positions `2n - 1` and
     * `2n` meet at position `n` of the round before (the legacy backend's `writeNextKoMatch`).
     */
    val nextKnockoutMatchNr: Int?
        get() {
            val nr = nr ?: return null
            if (groupId != KNOCKOUT_GROUP_ID || matchType?.id?.let { it in MOVES_WINNER_ON } != true) return null
            return ((nr / 1000) - 1) * 1000 + ((nr % 1000) + 1) / 2
        }

    /**
     * Puts the winner of the knockout match [previous] into its Side of this match: Side 1 for an odd
     * [previous] number, Side 2 for an even one. A Side that is already set is overwritten, as in the legacy
     * backend, so a corrected result moves the corrected winner on.
     */
    fun takeWinnerOf(previous: TournamentMatch) {
        require(previous.nextKnockoutMatchNr != null && previous.nextKnockoutMatchNr == nr) {
            "Only the winner of a knockout match that leads to this match moves on into it"
        }
        val winnerSideId = requireNotNull(previous.winnerSideId) { "Only a match with a winner moves its winner on" }
        if (requireNotNull(previous.nr) % 1000 % 2 == 1) {
            side1Id = winnerSideId
            team1 = previous.winner
        } else {
            side2Id = winnerSideId
            team2 = previous.winner
        }
    }

    /**
     * Puts a match that waits at a table on a second table as well, for a group that plays on two tables. The
     * match is started at one of them later.
     */
    fun assignSecondTable(tableId: Long) {
        require(state == MatchState.OnTable) { "Only a match waiting at a table can get a second table" }
        require(tableId != this.tableId) { "The second table must be another table" }
        secondTableId = tableId
        secondTableNumber = null
    }

    /**
     * Takes a match that waits at two tables off [tableId]; it keeps waiting at the other one ("Entfernen").
     */
    fun leaveOneTable(tableId: Long) {
        require(secondTableId != null) { "Only a match at two tables can leave one of them" }
        when (tableId) {
            secondTableId -> Unit
            this.tableId -> {
                this.tableId = secondTableId
                this.tableNumber = secondTableNumber
            }
            else -> throw IllegalArgumentException("The match is not at table $tableId")
        }
        secondTableId = null
        secondTableNumber = null
    }


    /**
     * The match is over at its table ("Frei"), its result is entered later: it leaves the table and waits for the
     * result in [MatchState.Finished]. Entering the result with [complete] makes it Completed.
     */
    fun free() {
        isPlayed = true
        isPlaying = false
        isKampflos = false
        winnerSideId = null
        leaveTable()
    }

    /**
     * Takes a match back from its table to [MatchState.Open] so it can be played again later.
     * Only the administrator takes a match back. The match is played
     * again from the start, so its result and start time are cleared.
     */
    fun takeBack() {
        isPlayed = false
        isPlaying = false
        isKampflos = false
        winnerSideId = null
        startTime = null
        clearResult()
        leaveTable()
    }

    /**
     * Records an interim set result, putting the match into playing mode
     * without completing it.
     */
    fun enterResult(sets: List<SetResult>) {
        applySets(sets)
        this.isPlaying = true
        this.isPlayed = false
        this.isKampflos = false
    }

    /**
     * Records the final result of the match and transitions it to [MatchState.Completed], or to
     * [MatchState.Walkover] when it was [kampflos]: a Side did not appear and the other wins with the entered
     * result. A match is won by the first side to reach three sets (best of five).
     */
    fun complete(sets: List<SetResult>, kampflos: Boolean = false) {
        val games1 = sets.count { it.pointsPlayer1 > it.pointsPlayer2 }
        val games2 = sets.count { it.pointsPlayer2 > it.pointsPlayer1 }
        require(games1 == 3 || games2 == 3) { "A match is won by the first side to reach three sets" }
        require(games1 != games2) { "The two sides cannot have an equal number of sets" }

        applySets(sets)
        this.isPlayed = true
        this.isPlaying = false
        this.isKampflos = kampflos
        this.winnerSideId = sideId(if (games1 > games2) 1 else 2)
        leaveTable()
    }

    private fun leaveTable() {
        tableId = null
        tableNumber = null
        secondTableId = null
        secondTableNumber = null
        clearCalls()
    }

    private fun clearResult() {
        sets = emptyList()
        sets1 = null
        sets2 = null
        balls1 = null
        balls2 = null
        resultRaw = null
        result = null
    }

    private fun applySets(sets: List<SetResult>) {
        this.sets = sets
        this.sets1 = sets.count { it.pointsPlayer1 > it.pointsPlayer2 }
        this.sets2 = sets.count { it.pointsPlayer2 > it.pointsPlayer1 }
        this.balls1 = sets.sumOf { it.pointsPlayer1 }
        this.balls2 = sets.sumOf { it.pointsPlayer2 }
        this.resultRaw = SetResult.toResultRaw(sets)
        this.result = "$sets1 : $sets2"
    }
}

/** The group id mktt gives every knockout match. */
const val KNOCKOUT_GROUP_ID = 999L

/** The knockout match types whose winner moves on: Halbfinale (2) to Runde 0 (8); the final (1) ends the bracket. */
private val MOVES_WINNER_ON = 2L..8L
