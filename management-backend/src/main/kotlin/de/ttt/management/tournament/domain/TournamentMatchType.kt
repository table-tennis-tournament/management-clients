package de.ttt.management.tournament.domain
/** The stage of a knockout match (Finale, Halbfinale, ...); [name] is empty when mktt stores none. */
class TournamentMatchType(var id: Long, var name: String = "")
