package de.ttt.management.tournament.infrastructure.web

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import de.ttt.management.tournament.domain.TournamentMatch
import org.springframework.boot.jackson.JacksonMixin

/**
 * Leaves the properties of a [TournamentMatch] that no client reads out of its JSON: the backend's own bookkeeping
 * (`resultRaw`, the set and ball counts, `winnerSideId`, `nextKnockoutMatchNr`) and the shortcuts `player1`,
 * `player2` and `winner`, which the clients get from `team1`, `team2` and `sets`.
 */
@JacksonMixin(TournamentMatch::class)
@JsonIgnoreProperties(
    "player1", "player2", "winner", "winnerSideId", "nextKnockoutMatchNr",
    "resultRaw", "sets1", "sets2", "balls1", "balls2", "playerIds", "tableIds", "callToAnnounce"
)
internal abstract class TournamentMatchJson
