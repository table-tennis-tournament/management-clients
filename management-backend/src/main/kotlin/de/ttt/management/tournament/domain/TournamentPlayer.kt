package de.ttt.management.tournament.domain

data class TournamentPlayer(
    var id: Long,
    /** Empty when mktt stores none. */
    var firstName: String = "",
    /** Empty when mktt stores none. */
    var lastName: String = "",
    var ttr: Int? = null,
    var paid: Boolean = false,
    var club: TournamentClub? = null,
    /** The disciplines the player is still in ([DisciplineParticipation]), sorted by id. */
    var types: List<Long> = emptyList()
)

/** The club a player plays for. */
data class TournamentClub(
    val id: Long,
    /** Empty when mktt stores none. */
    val name: String = ""
)
