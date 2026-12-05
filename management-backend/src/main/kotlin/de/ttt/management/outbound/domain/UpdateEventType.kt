package de.ttt.management.outbound.domain

/**
 * The catalogue of update event types and the [topic] each is published on (ADR 0003). The name is the event's
 * `type`.
 *
 * The clients keep a copy of this catalogue (`UPDATE_EVENT_TYPES` in `shared/update-events`) and must say for every
 * type of their Topics what it reloads. `UpdateEventCatalogueTest` records it in `expected/events/catalogue.json`,
 * which the client specs compare their copy with: a new type here fails the client tests until each client handles
 * it.
 */
enum class UpdateEventType(val topic: Topic) {
    MATCH_ASSIGNED(Topic.MATCHES),
    MATCH_STARTED(Topic.MATCHES),
    MATCH_START_UNDONE(Topic.MATCHES),
    MATCH_RESULT_UPDATED(Topic.MATCHES),
    MATCH_COMPLETED(Topic.MATCHES),
    MATCH_FREED(Topic.MATCHES),
    MATCH_TAKEN_BACK(Topic.MATCHES),
    MATCH_CALLED(Topic.MATCHES),
    MATCH_CALL_REQUESTED(Topic.MATCHES),
    MATCH_DELETED(Topic.MATCHES),
    MATCH_SIDES_SET(Topic.MATCHES),
    TABLE_LOCKED(Topic.TABLES),
    TABLE_UNLOCKED(Topic.TABLES),
    MATCH_LIST_CHANGED(Topic.QUEUE),
    PLAYER_REGISTERED(Topic.PLAYERS),
    PLAYER_UNREGISTERED(Topic.PLAYERS),
    PLAYER_ACTIVE_CHANGED(Topic.PLAYERS),
    PLAYER_PAID(Topic.PLAYERS),
    DISCIPLINE_COLORS_CHANGED(Topic.SETTINGS),
    DISCIPLINE_SHORT_NAME_CHANGED(Topic.SETTINGS)
}
