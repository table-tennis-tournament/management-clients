package de.ttt.management.tournament.domain
class TTTable(
    var id: Long,
    /** The table's number as mktt stores it (`tabl_name`); empty when mktt stores none. */
    var name: String = "",
    var active: Boolean = true,
    var isLocked: Boolean = false
)
