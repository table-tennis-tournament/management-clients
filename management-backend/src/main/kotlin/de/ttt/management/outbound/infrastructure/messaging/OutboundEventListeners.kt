package de.ttt.management.outbound.infrastructure.messaging

import de.ttt.management.outbound.application.OutboundService
import de.ttt.management.outbound.domain.UpdateEventType
import de.ttt.management.outbound.domain.UpdateScope
import de.ttt.management.registration.DisciplineColorsChanged
import de.ttt.management.registration.DisciplineShortNameChanged
import de.ttt.management.registration.PlayerActiveChanged
import de.ttt.management.registration.PlayerPaid
import de.ttt.management.registration.PlayerRegistered
import de.ttt.management.registration.PlayerUnregistered
import de.ttt.management.tournament.KnockoutMatchFilled
import de.ttt.management.tournament.MatchAssigned
import de.ttt.management.tournament.MatchCallRequested
import de.ttt.management.tournament.MatchCalled
import de.ttt.management.tournament.MatchCompleted
import de.ttt.management.tournament.MatchDeleted
import de.ttt.management.tournament.MatchFreed
import de.ttt.management.tournament.MatchListChanged
import de.ttt.management.tournament.MatchResultUpdated
import de.ttt.management.tournament.MatchStartUndone
import de.ttt.management.tournament.MatchStarted
import de.ttt.management.tournament.MatchTakenBack
import de.ttt.management.tournament.TableLockChanged
import org.springframework.stereotype.Component
import org.springframework.transaction.event.TransactionPhase
import org.springframework.transaction.event.TransactionalEventListener

/**
 * Translates domain events into update events; each [UpdateEventType] names its Topic.
 *
 * Listeners run after the originating transaction has committed, so a client that
 * re-fetches on an update event always reads the committed state. Events published
 * outside a transaction are delivered immediately (`fallbackExecution`).
 */
@Component
class OutboundEventListeners(private val outboundService: OutboundService) {

    // --- matches -----------------------------------------------------------

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchAssigned) {
        push(UpdateEventType.MATCH_ASSIGNED, scope(listOf(event.matchId), listOfNotNull(event.typeId) + event.affectedTypeIds, listOfNotNull(event.tableId, event.previousTableId)), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchStarted) {
        push(UpdateEventType.MATCH_STARTED, scope(listOf(event.matchId), listOfNotNull(event.typeId) + event.affectedTypeIds, listOfNotNull(event.tableId, event.previousTableId)), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchStartUndone) {
        push(UpdateEventType.MATCH_START_UNDONE, scope(listOf(event.matchId), listOfNotNull(event.typeId), listOf(event.tableId)), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchResultUpdated) {
        push(
            UpdateEventType.MATCH_RESULT_UPDATED,
            scope(listOf(event.matchId), listOfNotNull(event.typeId), listOfNotNull(event.tableId)), event
        )
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchCompleted) {
        push(
            UpdateEventType.MATCH_COMPLETED,
            scope(listOf(event.matchId), listOfNotNull(event.typeId) + event.affectedTypeIds, listOfNotNull(event.tableId)), event
        )
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchFreed) {
        push(UpdateEventType.MATCH_FREED, scope(event.matchIds, event.typeIds + event.affectedTypeIds, event.tableIds), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchTakenBack) {
        push(UpdateEventType.MATCH_TAKEN_BACK, scope(event.matchIds, event.typeIds + event.affectedTypeIds, event.tableIds), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchCalled) {
        push(UpdateEventType.MATCH_CALLED, scope(event.matchIds, event.typeIds, event.tableIds), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchCallRequested) {
        push(UpdateEventType.MATCH_CALL_REQUESTED, scope(listOf(event.matchId), listOfNotNull(event.typeId), event.tableIds), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchDeleted) {
        push(UpdateEventType.MATCH_DELETED, scope(event.matchIds, event.typeIds + event.affectedTypeIds, event.tableIds), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: KnockoutMatchFilled) {
        push(UpdateEventType.MATCH_SIDES_SET, scope(listOf(event.matchId), listOfNotNull(event.typeId), event.tableIds), event)
    }

    // --- tables ------------------------------------------------------------

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: TableLockChanged) {
        val type = if (event.locked) UpdateEventType.TABLE_LOCKED else UpdateEventType.TABLE_UNLOCKED
        push(type, scope(emptyList(), emptyList(), listOf(event.tableId)), event)
    }

    // --- queue -------------------------------------------------------------

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: MatchListChanged) {
        push(UpdateEventType.MATCH_LIST_CHANGED, scope(event.matchIds, event.typeIds, emptyList()), event)
    }

    // --- players -----------------------------------------------------------

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: PlayerRegistered) {
        push(UpdateEventType.PLAYER_REGISTERED, UpdateScope(), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: PlayerUnregistered) {
        push(UpdateEventType.PLAYER_UNREGISTERED, UpdateScope(), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: PlayerActiveChanged) {
        push(UpdateEventType.PLAYER_ACTIVE_CHANGED, UpdateScope(), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: PlayerPaid) {
        push(UpdateEventType.PLAYER_PAID, UpdateScope(), event)
    }

    // --- settings ----------------------------------------------------------

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: DisciplineColorsChanged) {
        push(UpdateEventType.DISCIPLINE_COLORS_CHANGED, scope(emptyList(), event.disciplineIds, emptyList()), event)
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    fun on(event: DisciplineShortNameChanged) {
        push(UpdateEventType.DISCIPLINE_SHORT_NAME_CHANGED, scope(emptyList(), listOf(event.disciplineId), emptyList()), event)
    }

    private fun push(type: UpdateEventType, scope: UpdateScope, payload: Any) =
        outboundService.pushUpdate(type, scope, payload)

    private fun scope(matchIds: List<Long>, typeIds: List<Long>, tableIds: List<Long>) =
        UpdateScope(matchIds.distinct(), typeIds.distinct(), tableIds.distinct())
}
