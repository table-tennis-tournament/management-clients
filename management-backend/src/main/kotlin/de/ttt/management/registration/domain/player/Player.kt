package de.ttt.management.registration.domain.player
class Player(
    /** `null` only for a player that has not been saved yet. */
    var id: Long? = null,
    /** Empty when mktt stores none. */
    var firstName: String = "",
    /** Empty when mktt stores none. */
    var lastName: String = "",
    var sex: String? = null,
    var ttr: Int? = null,
    var club: Club? = null,
    var paid: Boolean = false,
    var active: Boolean = true
)
