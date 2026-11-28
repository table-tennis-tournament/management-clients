package de.ttt.management.registration.domain.discipline
class Discipline(
    var id: Long,
    /** Empty when mktt stores none. */
    var name: String = "",
    var kind: Int = 0,
    var active: Boolean = true
)
