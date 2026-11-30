package de.ttt.management.tournament.infrastructure.web

import de.ttt.management.tournament.application.TableService
import de.ttt.management.tournament.application.TableStatus
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping
@Tag(name = "Table Management", description = "Operations for managing table tennis tables, including locking and unlocking")
class TableController(
    private val tableService: TableService
) {

    @PostMapping("/table/{nr}/lock")
    @Operation(summary = "Lock table", description = "Locks a table to prevent it from being assigned to matches.")
    fun lockTable(
        @Parameter(description = "Number of the table to lock (not its id)") @PathVariable nr: Long
    ): ResponseEntity<Map<String, Any>> {
        val success = tableService.lockTableNumber(nr)
        return if (success) {
            ResponseEntity.ok(mapOf("success" to true))
        } else {
            ResponseEntity.badRequest().body(mapOf("success" to false, "message" to "Table not found"))
        }
    }

    @PostMapping("/table/{nr}/unlock")
    @Operation(summary = "Unlock table", description = "Unlocks a previously locked table.")
    fun unlockTable(
        @Parameter(description = "Number of the table to unlock (not its id)") @PathVariable nr: Long
    ): ResponseEntity<Map<String, Any>> {
        val success = tableService.unlockTableNumber(nr)
        return if (success) {
            ResponseEntity.ok(mapOf("success" to true))
        } else {
            ResponseEntity.badRequest().body(mapOf("success" to false, "message" to "Table not found"))
        }
    }

    @GetMapping("/tables")
    @Operation(
        summary = "Get the Table status of the tables",
        description = "Every table with the match being played at it and the matches waiting there, by number. With table_manager only the tables of that table manager, with free=true only the unlocked tables where nothing is played or waiting."
    )
    fun getTables(
        @Parameter(description = "ID of the table manager whose tables to return") @RequestParam(name = "table_manager", required = false) tableManager: Long?,
        @Parameter(description = "Only the free tables") @RequestParam(defaultValue = "false") free: Boolean
    ): List<TableStatus> = tableService.getTableStatuses(tableManager, free)
}
