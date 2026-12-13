package de.ttt.management.tournament.application

import de.ttt.management.tournament.domain.*
import de.ttt.management.tournament.TableLockChanged
import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service("tournamentTableService")
class TableService(
    private val ttTableRepository: TTTableRepository,
    private val matchRepository: TournamentMatchRepository,
    private val matchService: MatchService,
    private val eventPublisher: ApplicationEventPublisher
) {

    fun getAllTables(): List<TTTable> = ttTableRepository.findAll().sortedBy { it.name.toIntOrNull() ?: Int.MAX_VALUE }

    fun getFreeTables(): List<TTTable> {
        val allTables = ttTableRepository.findAll()
        val occupiedTableIds = matchRepository.findAtTables().flatMap { it.tableIds }.toSet()
        return allTables
            .filter { !it.isLocked && it.id !in occupiedTableIds }
            .sortedBy { it.name.toIntOrNull() ?: Int.MAX_VALUE }
    }

    /**
     * The Table status of every table, or only of the tables of [tableManager]; with [free] only the free ones
     * (unlocked, nothing played or waiting).
     */
    fun getTableStatuses(tableManager: Long? = null, free: Boolean = false): List<TableStatus> {
        val tables = if (tableManager == null) ttTableRepository.findAll() else getTablesForManager(tableManager)
        val tableIds = tables.map { it.id }.toSet()
        val statuses = tableStatuses(tables, matchRepository.findAtTables().filter { m -> m.tableIds.any { it in tableIds } })
        return if (free) statuses.filter { it.isFree() } else statuses
    }

    fun getTableByName(name: String): TTTable? = ttTableRepository.findByName(name).orElse(null)

    @Transactional
    fun lockTable(id: Long): Boolean {
        return setLocked(id, true)
    }

    @Transactional
    fun unlockTable(id: Long): Boolean {
        return setLocked(id, false)
    }

    /** Locks the table with the number [number] (its name), as the clients and the legacy backend address it. */
    @Transactional
    fun lockTableNumber(number: Long): Boolean = idOfNumber(number)?.let { setLocked(it, true) } ?: false

    @Transactional
    fun unlockTableNumber(number: Long): Boolean = idOfNumber(number)?.let { setLocked(it, false) } ?: false

    private fun idOfNumber(number: Long): Long? = getTableByName(number.toString())?.id

    /** Locks or unlocks table [id]; a table already in that state stays as it is and publishes nothing. */
    private fun setLocked(id: Long, locked: Boolean): Boolean {
        val table = ttTableRepository.findById(id).orElse(null) ?: return false
        if (table.isLocked == locked) return true
        ttTableRepository.setLocked(id, locked)
        eventPublisher.publishEvent(TableLockChanged(tableId = id, locked = locked))
        return true
    }

    @Transactional
    fun setMatchToTable(tableName: String, matchIds: List<Long>): Boolean {
        val table = getTableByName(tableName) ?: return false
        var allSuccess = true
        for (matchId in matchIds) {
            if (!matchService.assignMatch(matchId, table.id)) {
                allSuccess = false
            }
        }
        return allSuccess
    }

    /**
     * Puts matches waiting at a table on the table named [tableName] as their second table ("2.Tisch"). Only the
     * matches waiting at one table that [isSecondTableAllowed] get a second table; otherwise nothing changes.
     */
    @Transactional
    fun setMatchToSecondTable(tableName: String, matchIds: List<Long>): Boolean {
        val table = getTableByName(tableName) ?: return false
        val matches = matchIds.map { matchService.getMatch(it) ?: return false }
        val fromTableId = matches.map { it.tableId }.distinct().singleOrNull() ?: return false
        val waiting = matchRepository.findAtTables().filter { it.tableId == fromTableId && it.state == MatchState.OnTable }
        if (!isSecondTableAllowed(waiting)) return false
        return matchIds.map { matchService.assignSecondTable(it, table.id) }.all { it }
    }

    fun getTablesForManager(managerId: Long): List<TTTable> {
        val tableNumbers = TABLE_MANAGER_TABLES[managerId] ?: return emptyList()
        return ttTableRepository.findAll()
            .filter { it.name.toIntOrNull() in tableNumbers }
            .sortedBy { it.name.toIntOrNull() ?: Int.MAX_VALUE }
    }

    companion object {
        /**
         * Maps a table-manager id to the physical table numbers that manager is responsible for.
         * Migrated from the legacy backend's hardcoded `getByTablemanager` switch.
         */
        val TABLE_MANAGER_TABLES: Map<Long, Set<Int>> = mapOf(
            1L to setOf(1, 2, 3, 4, 5),
            2L to setOf(6, 7, 8, 11, 12),
            3L to setOf(9, 10, 13, 14, 15),
            4L to setOf(16, 17, 18, 19, 20),
            5L to setOf(21, 22, 23, 24)
        )
    }
}
