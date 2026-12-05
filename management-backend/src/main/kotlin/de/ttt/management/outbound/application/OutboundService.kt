package de.ttt.management.outbound.application

import de.ttt.management.outbound.domain.UpdateEventType
import de.ttt.management.outbound.domain.UpdateScope
import de.ttt.management.outbound.domain.WebSocketSender
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class OutboundService(private val webSocketSender: WebSocketSender) {

    /**
     * Publishes a thin update event on the Topic of its [type]. The envelope is
     * `{"type": ..., "scope": {matchIds, typeIds, tableIds}, "payload": ...}`.
     */
    fun pushUpdate(type: UpdateEventType, scope: UpdateScope, payload: Any) {
        val topic = type.topic
        // the change is already committed; a failing push must not turn the request into an error
        try {
            webSocketSender.send(
                topic.destination,
                mapOf("type" to type.name, "scope" to scope, "payload" to payload)
            )
        } catch (e: Exception) {
            log.error("Could not push update event {} to {}", type, topic.destination, e)
        }
    }

    private companion object {
        val log: Logger = LoggerFactory.getLogger(OutboundService::class.java)
    }
}
