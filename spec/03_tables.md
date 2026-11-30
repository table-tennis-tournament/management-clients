# Table Management

This document specifies the functionality for managing tournament tables.

## Table Attributes
- **ID**: Internal unique identifier.
- **Table Number**: The physical table number in the venue. It differs from the ID; the endpoints say which of the two they take.
- **Locked**: A locked table is not used for assignments or the automatic start.
- **Matches**: The matches assigned to or being played on the table.

## Table Operations
- **Overview**: Administrators see a list of all tables and their current status (Free, Occupied). In the Tables and
  the Assign view, a table with a started match shows its current result (the Sets won and the points of each Set) and
  when it started and for how long it has been running (`startTime`).
- **Match Assignment**: A match can be assigned to a specific table.
- **Multiple Assignments**: Some tables may support multiple matches assigned in a sequence (Match List).

## Table Status
Every client shows a table from its **Table status** (`GET /tables`), which the backend derives once:
- `playing`: the match being played at the table (Started), or `null`.
- `waiting`: the matches waiting at the table (At Table), also those for which it is the second table, by discipline
  and match number.
- Each match carries its discipline, group, stage, both Sides with each player's club and calls (`callNumber`,
  `callRequested`), its Sets, the Sets won and the winner, its Call (`callNumber`, `requestedCallNumber`,
  `firstCallTime`), `startTime` and, for a match at two tables, `otherTableNumber`.
- `secondTableAllowed`: "2.Tisch" is possible: the waiting matches are at least two of one group of at least four
  players, and none waits at two tables yet. The backend also rejects a second table otherwise.

A table is **Free** when it is not locked and nothing is played or waiting there; **Occupied** otherwise; **Locked**
when it is taken out of use.

The Tables and the Assign view show the match being played (with "+n wartend" when others wait), else the only
waiting match, else the waiting group ("Offene Spiele: n").

## Table Managers
Each table manager looks after a fixed set of tables (manager 1: tables 1-5, 2: 6-8, 11, 12, 3: 9, 10, 13-15,
4: 16-20, 5: 21-24) in the Table Manager View.

## API Endpoints

All paths are relative to the backend's `/api/v2` prefix (for example `GET /api/v2/players/all`). Commands answer
`{"success": true}`, or a 400 with `{"success": false, "message": ...}` when they are rejected. The OpenAPI description
is served by the backend itself (port 8080, not through nginx) at `/v3/api-docs`, with a Swagger UI at `/api-docs-ui`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/tables` | The Table status of every table, by number. `?table_manager={id}`: only that table manager's tables; `?free=true`: only the free ones. |
| `POST` | `/table/{nr}/lock` | Lock the table with the **number** `{nr}`. |
| `POST` | `/table/{nr}/unlock` | Unlock the table with the **number** `{nr}`. |
| `POST` | `/match/matchtotable/{nr}` | Assign matches to the table with the **number** `{nr}`. Body: `[matchId, ...]`. |
| `POST` | `/match/matchtosecondtable/{nr}` | Let matches at a table wait at the table with the **number** `{nr}` as well (a group on two tables). Body: `[matchId, ...]`. |
| `POST` | `/match/remove/{tableId}` | Take matches that wait at two tables off the table with the **id** `{tableId}`; they keep waiting at the other. A match at one table only is rejected. Body: `[matchId, ...]`. |
| `GET` | `/match/allmatchtable` | Which match is on which table: `[{"matchId", "tableId"}]`. |

Locks are published on the `tables` topic (`TABLE_LOCKED`, `TABLE_UNLOCKED`); assignments on the `matches` topic.
