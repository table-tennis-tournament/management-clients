package de.ttt.management.outbound

import de.ttt.management.ExpectedJson
import de.ttt.management.outbound.domain.Topic
import de.ttt.management.outbound.domain.UpdateEventType
import org.junit.jupiter.api.Test
import tools.jackson.databind.json.JsonMapper
import java.nio.file.Files
import java.nio.file.Path
import kotlin.io.path.extension
import kotlin.io.path.name
import kotlin.test.assertEquals

/**
 * The catalogue of update event types, as the clients see it. `expected/events/catalogue.json` is the backend's side
 * of the contract with the clients' `UPDATE_EVENT_TYPES`, whose specs compare it with this file.
 */
class UpdateEventCatalogueTest {

    private val mapper = JsonMapper.builder().build()
    private val events = Path.of("src/test/resources/expected/events")

    @Test
    fun `records the event types of every topic`() {
        val catalogue = Topic.entries.associate { topic ->
            topic.name.lowercase() to UpdateEventType.entries.filter { it.topic == topic }.map { it.name }
        }

        ExpectedJson.assertMatches("events/catalogue", mapper.writeValueAsString(catalogue))
    }

    @Test
    fun `every event type has a recorded event in the folder of its topic`() {
        val recorded = Files.walk(events).use { paths ->
            paths.filter { it.extension == "json" && it.parent != events }
                .map { it.parent.name to mapper.readTree(it.toFile()).get("type").asString() }
                .toList()
        }.toSet()

        assertEquals(
            UpdateEventType.entries.map { it.topic.name.lowercase() to it.name }.toSet(),
            recorded
        )
    }
}
