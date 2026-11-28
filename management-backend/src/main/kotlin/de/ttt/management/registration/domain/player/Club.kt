package de.ttt.management.registration.domain.player
/** [name] is empty when mktt stores none, and before the club is read back. */
class Club(var id: Long, var name: String = "")
