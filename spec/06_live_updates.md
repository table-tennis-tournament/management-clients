# Real-time Updates and Public Display

This document specifies the functionality for real-time synchronization between the tournament server and its clients.

## WebSocket Synchronization

Clients receive *update events* over STOMP on a native WebSocket at `/ttt-websocket` (see ADR 0002 and ADR 0003); there is no SockJS fallback. An update event only says that something changed: clients re-fetch the affected state over REST.

Update events are published after the originating transaction commits, on five topics that follow the modules and use cases:

- `matches`: match assignment, start and undone start, results, completion, free, take back and deletion.
- `tables`: table lock and unlock.
- `queue`: changes to the ordered match list.
- `players`: player registration, payment and active state.
- `settings`: discipline colors and short names.

The envelope is `{"type": "MATCH_COMPLETED", "scope": {"matchIds": [42], "typeIds": [8], "tableIds": [3]}, "payload": {...}}`. The *scope* names the part of the tournament the event refers to, so a client can ignore events that do not concern what it currently displays. admin-view listens to all five topics; tablemanager-view listens to `matches` and `tables`; the result view listens to `matches` and `tables`.

The event types and their topics are a fixed catalogue: the backend's `UpdateEventType`, recorded in `management-backend/src/test/resources/expected/events/catalogue.json`. Each client declares, for every type of the topics it listens to, what it reloads, or that it reloads nothing; a client that leaves a type out does not compile.

There is no replay buffer. A client that may have missed events reloads the complete state it displays through REST on every connect: after a reconnect, and on the first connect too, since an event can come between the initial load and the first connect.

## Table Manager Application

Referees use a specialized application to manage their assigned tables.

- **Table Overview**: See which matches are currently active on their table.
- **Call Players**: Start or repeat a call for players directly from the table.
- **Live Scoring**: Enter set-by-set results as they happen.
- **Complete Match**: Finalize the result and notify the central server.
- **Start**: Start a waiting match once every player has arrived at the table.
- **Undo Start**: Let a match started by mistake wait at the table again ("Zurück"), while no Set is entered.
- **Auto-Update**: Reflect changes made in the central administration (for example a re-assigned match), and reload the tables after a reconnect.

## Result View (Public Display)

A public-facing application intended for display on monitors or projectors in the venue. It subscribes to the `matches` and `tables` topics (`src/app/updates/result-updates.ts`). A discipline reloads when a result in it changes; assignments, starts and calls are ignored there. The tables reload on every event that changes what is played or who is called, while they are shown. After a reconnect it reloads the disciplines, the displayed matches and the shown tables.

- **Discipline Overview**: One tab per active discipline with its groups (matches and results, a mark when a group is complete) and its knockout bracket.
- **Live Results**: The displayed discipline updates as results are entered.
- **Tables** ("Tische", a button next to the disciplines): every unlocked table by number with the match being played,
  its discipline, stage, both Sides (the club for Singles), the Set scores and the Sets won; a table without one is
  shown as "frei". Beside them, while there are any, the announced Second and Third calls whose players have not
  arrived: the called player, the table number and "2. Aufruf" or "3. Aufruf" in red, Third calls first. A requested
  call shows once the caller has announced it; a started match's players have arrived.
- Not implemented: lists of recently finished matches and of the next matches in the queue.

## API Endpoints

Paths include the backend's `/api/v2` prefix; the full lists are in the other specifications.

- `GET /api/v2/match/typeid/{typeId}`: matches of a discipline, used by the result view.
- `GET /api/v2/tables`: the Table status of every table, used by the result view's tables (and with `?table_manager={id}` by the table manager).
- `GET /api/v2/match/played/all`: recently finished matches.
- `GET /api/v2/testsocket`: kept for the legacy clients; answers `{"success": true}` and sends nothing.
