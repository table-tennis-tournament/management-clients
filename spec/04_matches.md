# Match Management and Lifecycle

This document specifies the functionality for the tournament match lifecycle.

## Match Lifecycle States
A match progresses through several states (the backend `MatchState`, sent as `state` on every Match DTO):
- **Open**: The match is eligible to be played but neither queued nor assigned to a table.
- **InQueue**: The match is in the Queue and is put on a table automatically when one becomes free.
- **OnTable** (At Table): The match has been assigned to a table but has not started; its players are being called.
- **Started**: The match is being played. The table manager starts it once every player of both Sides has arrived at
  the table.
- **Completed**: The match is over, and the final result has been recorded.
- **Finished**: The match has been played and has left its table ("Frei"); its result is entered later.
- **Walkover**: The match is not played ("kampflos"): a Side did not appear, and the other wins it with 3:0 sets and 33:0 points.

## Match DTO
The `/match` endpoints send a match as `MatchDto`, an allow-list of what the clients read: `id`, `state`,
`callNumber`, `firstCallTime`, `startTime`, `team1` and `team2` (each player's `id`, names, `ttr`, `club` and the
disciplines they are still in, `types`), `side1Id` and `side2Id` (the ids a group's standings name the Sides by), `type`,
`playGroup`, `matchType`, `result`, `sets`, `tableId`, `tableNumber` and `isPlayable`. mktt's flags behind the state
(`matc_played`, `matc_isplaying`, ...) stay in the backend.

## Player Calling
Matches at a table are called at the caller desk. The calls are not states. Every player of a match has their own
call count; every Match DTO carries `callNumber` (the highest of its players: 0 = not called yet, 1-3 = first to third
call) and `firstCallTime`. The calls of each player and `requestedCallNumber` (the call a waiting request announces, 2
or 3; 0 while none waits) are part of the Table status ([Tables](03_tables.md)). Like `startTime`
(when the match was assigned, then when it was started), `firstCallTime` carries its offset, e.g.
`2026-11-16T10:00:00+01:00`: the backend may run in UTC while the browsers count in local time.
- **First Call**: Assigning a match to a table puts it on the caller's list (`/matchaggregates/caller`). The caller
  announces it ("OK", `POST /match/call`): every player's call becomes 1 and the waiting time starts.
- **Second and Third Call**: When players have not appeared, the table manager ticks them and requests their next call
  (`POST /playercall/{matchId}` with their ids). The request waits on the caller's list (`/matchaggregates/secondCall` or
  `/thirdCall`, by the call it announces, naming only the requested players) until the caller announces it ("OK",
  `POST /playercall/announce`); then each requested player's call goes up by one. One request per match waits at a time;
  the Third call is a player's last. The table manager requests calls only for a match waiting at a table: starting it
  means every player has arrived, so a request still waiting is withdrawn (the calls announced so far stay), and a
  started match cannot be called again.
- **Waiting time**: the tablemanager, the Assign view and the caller's lists show the minutes since the first Call.
- Leaving the table (take back, reassignment, result, Frei) clears the calls. The administrator ends a match kampflos
  in the Assign view, usually after the Third call (see Walkover below).
- **Referees**: Assigning a referee during the call is not supported by the backend; the referee list stays empty.

## Match Planning (Supervisor)
Administrators use a "Match List" or "Supervisor View" to plan matches:
- **Playability**: A match is *playable* when both Sides are present and none of its players is in a match on a table, in any discipline (`isPlayable` on every Match DTO).
- **Queue**: Matches (or a group of matches) are added to the Queue at a position and can be moved or removed.
- **Second table**: A group of at least four players may play on two tables ("2.Tisch"); the backend rejects it
  otherwise (see `secondTableAllowed` in [Tables](03_tables.md)). Its matches at a table then
  wait at a second, free table as well (`otherTableNumber` in the Table status). A match is started at
  one of its two tables and leaves the other; it cannot be started at a third.
- **Auto-start**: When the Queue is active, the system puts the first playable entry on a free table (At Table, as an assignment would); an entry that shares a player with an earlier, unplayable entry waits. Its matches are called there, and the table manager starts the one whose players have arrived.

## Undo Start, Take Back and Free
- **Undo start** ("Zurück"): The table manager started the wrong match, for example of a group waiting at the table. The started match waits At Table again, at the table it was started at, with its calls as they were (a match that was never called goes back on the caller's list). A call request withdrawn on start stays withdrawn, and a second table the match left on start is not restored. Only a match without an entered Set can be undone.
- **Take back**: The administrator takes a match on a table (assigned or being played) back to Open; its call and its result are cleared, so it is played again from the start.
- **Free** ("Frei"): A played match leaves its table before its result is entered; it becomes Finished and waits in the
  administrator's result list. Entering the result completes it.
- **Walkover** ("Kampflos"): In the Assign view the administrator enters the result of the Side that was there, usually `0 0 0` (or `-0 -0 -0`), and ticks "Kampflos". The match becomes Walkover with that winner and result, leaves its table, counts in the group standings and moves its winner on in the knockout stage. When neither Side appeared, the administrator still names a winner; if that player misses the next knockout match too, it is entered kampflos in the same way. Result displays show "kampflos" for the winner instead of the Sets.

## Knockout Stage
A knockout match (group `999`) of the types Halbfinale (2) to Runde 0 (8) moves its winner on when its final result
is set, in the same transaction, as the legacy backend's `writeNextKoMatch` did. mktt numbers a knockout match
`round * 1000 + position`; the winner of match `nr` goes to match `((nr / 1000) - 1) * 1000 + ((nr % 1000) + 1) / 2`
of the same discipline, as its Side 1 when `nr` is odd and as its Side 2 when it is even. A doubles winner moves on
as its double. The Side is overwritten whenever a final result is set again, even when the next match is already
being played; taking a match back leaves the next match alone. Nothing moves on from the final (type 1), and a
missing next match is only logged. The next match is announced with `MATCH_SIDES_SET`.

## Result Entry
A Set is won with 11 points and a lead of two; a Match is won by the first Side to win three Sets (best of five).
An interim result keeps the match running; a final result completes it. Results can be entered via:
- **Administrative Interface**: Manually entering the score (e.g., 3:0 or set-by-set results).
- **Table Manager App**: Referees enter set-by-set results on a mobile device/tablet.
- **QR Code Scanner**: Referees scan a QR code on the match sheet to quickly access the result entry form.

## API Endpoints

All paths are relative to the backend's `/api/v2` prefix (for example `GET /api/v2/players/all`). Commands answer
`{"success": true}`, or a 400 with `{"success": false, "message": ...}` when they are rejected. The OpenAPI description
is served by the backend itself (port 8080, not through nginx) at `/v3/api-docs`, with a Swagger UI at `/api-docs-ui`.

Sets are sent as `[[pointsSide1, pointsSide2], ...]`, for example `[[11,5],[11,7],[11,3]]`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/match/all` | All matches. |
| `GET` | `/match/{id}` | One match. |
| `GET` | `/match/typeid/{typeId}` | The matches of a discipline (result view). |
| `GET` | `/match/open/all`, `/match/open/typeid/{typeId}` | Matches that are not played yet. |
| `GET` | `/match/played/all`, `/match/played/typeid/{typeId}` | Played matches. |
| `POST` | `/match/start/{id}/{tableId}` | Start a match on the table with the **id** `{tableId}`. |
| `POST` | `/match/undoStart/{id}` | Undo the start of a match without an entered Set (the table manager's "Zurück"): it waits at its table again. |
| `POST` | `/match/takeBack` | Take back matches. Body: `[matchId, ...]`. |
| `POST` | `/match/free` | Free matches: they leave their table and wait for their result (Finished). Body: `[matchId, ...]`. |
| `POST` | `/match/updateResult/{id}` | Enter an interim result; the match keeps running. Body: sets. |
| `POST` | `/match/setResult/{id}` | Enter the final result and complete the match; `?kampflos=true` makes it a Walkover won with that result. Body: sets. |
| `POST` | `/match/call` | First call of matches. Body: `[matchId, ...]`. |
| `POST` | `/playercall/{matchId}` | Request the next call of the players who have not appeared. Body: `[playerId, ...]`. |
| `POST` | `/playercall/announce` | Announce the requested calls of matches. Body: `[matchId, ...]`. |
| `GET` | `/matchaggregates/caller`, `/secondCall`, `/thirdCall` | Per table, the first Calls to announce and the requested Second and Third calls, with `callNumber`, `firstCallTime` and the players to call. |
| `DELETE` | `/match/{id}` | Delete a match. |
| `GET` | `/match/loadnew` | Kept for the legacy clients; does nothing. |
| `GET` | `/matchlist/all` | The Queue: `[{"uuid", "matchIds", "asGroup", "position"}]`. |
| `GET` | `/matchlist/next` | The entry auto-start would put on a table next (none while the Queue is inactive). |
| `POST` | `/matchlist/add` | Add to the Queue. Body: `{"matchIds", "asGroup", "position"}`; only Open matches are added. |
| `POST` | `/matchlist/move/{uuid}/{position}` | Move a Queue entry. |
| `DELETE` | `/matchlist/{uuid}` | Remove a Queue entry; its matches become Open. |
| `POST` | `/matchlist/active/{true\|false}` | Switch auto-start on or off. |
| `POST` | `/matchlist/auto-start` | Put the next playable Queue entries on the free tables now. |

Every change is published on the `matches` topic (`MATCH_ASSIGNED`, `MATCH_STARTED`, `MATCH_START_UNDONE`, `MATCH_RESULT_UPDATED`,
`MATCH_COMPLETED`, `MATCH_FREED`, `MATCH_TAKEN_BACK`, `MATCH_CALLED`, `MATCH_CALL_REQUESTED`, `MATCH_SIDES_SET`,
`MATCH_DELETED`) or, for the Queue, as
`MATCH_LIST_CHANGED` on the `queue` topic (see [Real-time Updates](06_live_updates.md)).
