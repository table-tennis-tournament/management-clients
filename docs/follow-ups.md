# Follow-ups found during the live-update analysis

These issues are not caused by the WebSocket (STOMP) migration. They were found while analysing why updates do not reach the clients. They influence what a client sees after a re-fetch, but they are tracked separately from the live-update work (ADR 0003) and must not be mixed into it.

## 1. Match state mismatch in admin-view

Resolved by architecture review candidate 3: the clients use the backend `MatchState` names plus `callNumber` through `shared/match-state`, and `TableController.legacyState` is gone. The admin result list lists *Finished* matches, which is how freed ("Frei") matches wait for their result; unplayed matches are *Walkover* and are not listed.

## 2. Tablemanager DTO mismatches

Resolved: `Table` declares `table_id`, `table_number` and `table_manager_id` as numbers, the backend sends each player's club, the player dialog's ids reach `POST /playercall/{matchId}`, and the navigation lists table managers 1-5 like the routes.

## 3. Standalone Dockerfiles and nginx configs

Resolved: the per-app `Dockerfile`s, their `my_server_block.conf` and `admin-view/docker-compose.yml` were unused and broken, and are deleted. All clients ship in the image built from `Dockerfile-clients` with the root `my_server_block.conf`.

## 4. result-view

Resolved: result-view follows the `matches` topic with its own copy of `src/app/shared/update-events/` and the config `src/app/updates/result-updates.ts`; it reloads the displayed discipline when one of its results changes. The selected discipline lives in the store (`selectedTypeId`), so reloads keep the tab, the hardcoded `loadMatches({typeId: 8})` is gone, and `team-item` shows the club the backend now sends. `e2e/live-updates.spec.ts` checks a result entered elsewhere appears without reloading. The result components use `OnPush` and track groups and matches, so a reload keeps the rendered cards.

## 5. PlantUML diagrams

Resolved: `container.puml` and `backend-components.puml` show the Kotlin/Spring Boot backend, its Spring Modulith modules, the domain events between them and the STOMP topics; arc42 chapters 1, 2, 5 and 7 no longer describe the Scala/Play backend.

## 6. Rename "stop" to "take back"

Resolved, then superseded: the table manager's "Zurück" no longer takes a match back. It is **Undo start**
(`POST /api/v2/match/undoStart/{id}`, `MatchService.undoStart`): the match waits at its table again. Take back is the
administrator's (`POST /api/v2/match/takeBack`); `POST /api/v2/match/takeBack/{id}` is removed. The deprecated alias `POST /api/v2/match/stop/{id}` shipped in v8.0.0-alpha and v8.0.2-beta and is removed (`MatchResourceIT` checks it is not found).

## 7. Group standings in result-view

Resolved: `GET /api/v2/groups/standings/{typeId}` (`grouping` module, `GroupsResourceIT`) returns each group's rows by place. result-view loads them with the matches, names each side by the players of its matches (`side1Id`/`side2Id`) and shows a standings table above each group's matches; it shows the matches alone when the standings do not load. No new event: the standings are written in the transaction of the result, before its update event reaches result-view.

## 8. Other open items

All resolved:

- Playwright 1.65.1 installs its browsers on Ubuntu 26.04 (the sandbox and GitHub's `ubuntu-latest`); the e2e suites of all three clients pass locally and run in CI.
- `MATCH_LIST_CHANGED` names the queued matches, those just added to or removed from the queue, and their disciplines.
- Assigning, starting, completing, freeing, taking back and deleting a match carry `affectedTypeIds`: the other disciplines whose open matches of the same players change `isPlayable`. The outbound scopes include them.
- admin-view has e2e tests for the reconnect resync and for `TABLE_LOCKED`/`TABLE_UNLOCKED`, `PLAYER_PAID`, `PLAYER_ACTIVE_CHANGED` and `DISCIPLINE_COLORS_CHANGED` (`e2e/live-updates.spec.ts`). Writing them found two backend bugs, both fixed: `/table/{nr}/lock` treated the table number as the id, and a hex text color did not fit the color table (now `mgmt_type_display`).
- The table manager retries a failed load twice and its error snackbar offers "Erneut laden".
- The table manager's table, table list and match item components use `OnPush`, compute the started match and the calls once per table change, and track tables and matches by id.
- The simple broker sends and expects STOMP heartbeats every 10 s (`WebSocketHeartbeatIT`).

## 9. After the Angular 22 update

All resolved:

- **Zoneless.** zone.js is gone from all three clients (dependency, polyfills, test setup). Angular 22 is zoneless by
  default; tablemanager-view and result-view already ran zoneless and only loaded zone.js, and admin-view dropped its
  `provideZoneChangeDetection()`. Nothing relied on zone-triggered change detection: state reaches the templates through
  the store (`async` pipe, `toSignal`) or template events, and no component sets fields from timers or callbacks.
  Without zone.js the first load renders before the reload that follows the first connect, which exposed two
  reload flickers the e2e tests then hit: the admin table grid and the caller's match list were replaced by a spinner
  on every reload, so a drag onto a table failed when an update event arrived. Both keep their content while
  reloading now; the spinner shows only before the first load. A knockout stage closed in the supervisor view came
  back whenever the view rebuilt its tab (any reload of the matches); it stays closed now until the page is reloaded.
- **OnPush everywhere.** Every component in the three clients uses `ChangeDetectionStrategy.OnPush`, and the lint rule
  `@angular-eslint/prefer-on-push-component-change-detection` is on again. team-item's discipline colors and the
  supervisor page's color are signals (`toSignal`), not fields set in a subscription.
- **Sass `@import`.** tablemanager-view and result-view load their Material theme (deeppurple-amber) from
  `angular.json` only and use `@use` for Bootstrap; they no longer load indigo-pink underneath.
- **Console errors in admin-view.** The result list's quick entry keeps the typed Sets by match id instead of binding
  `ngModel` to the frozen store match; its "Zurück" button takes the match back (it emitted nothing before). The result
  modal's input has a `name` (NG01352).
- **Flaky reconnect e2e tests.** Not flaky: the client skipped the resynchronization on the first connect, and the test
  drops messages before the first `CONNECTED` frame arrives, so the reconnect was the first connect. A real gap: an
  event between the initial load and the first connect was never shown. `shared/update-events` now resynchronizes on
  every connect (ADR 0003 amended). Both reconnect tests now cut the connection only after the first connect and its reload.
- **Found with the startup resynchronization.** The admin discipline select jumped back to its first entry
  ("Warteschlange") on every reload of the disciplines, for example when a player was registered elsewhere; it now
  keeps a chosen discipline while it exists. The Assign view's match lists and the admin table list tracked their items
  by identity, so every reload re-created them (and broke a drag in progress); they track by id now.
- **TypeScript strict mode.** All three clients compile with `strict: true` (TypeScript 6's default). The models say what the backend always sends (`Match.team1`/`team2`, `Match.id`, `TableDto.id`/`number` in admin-view, the players of a Match in the other two), and selections that can be missing say so.
- **The caller's `tableNumbers` held table ids.** `MatchAggregate.tableNumbers` now holds the table's number, as players see it; the caller showed the id before, which differs in real data (`MatchAggregatesResourceIT`, "names the table by its number, not its id").
- **No needless nulls in the API.** The backend sends a value wherever it has one (empty names, `requestedCallNumber` 0, ids always set) and leaves out what no client reads (a match's `player1`, `player2`, `winner`, `winnerSideId`, `nextKnockoutMatchNr`, `resultRaw`, set and ball counts; the players' contact fields, which are no longer read or written back either). The client models say `T | null` where the backend sends `null` and are required everywhere else; specs build them with `src/app/testing/test-data.ts`. See "Missing values" in `spec/README.md`.
- **Angular strict mode.** All three clients also use the rest of Angular's strict options: `strictTemplates`, `strictInputAccessModifiers`, `strictInjectionParameters`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns` and `noFallthroughCasesInSwitch`.

## 10. Result-view rotation

Resolved by removal: the result view's "Stop" checkbox suggested the display cycles through the disciplines on its own,
but `ResultComponent.startTimer()` was empty. The checkbox and the unused timer fields are gone; the display shows the
discipline (or "Tische") chosen by its buttons.

## 11. Architecture review of 2026-11-30: deepening opportunities

The review looked at the modules changed most in the preceding 60 commits.

Resolved: candidate 1, one read model for what is at a Table. The backend builds the **Table status**
(`tableStatuses`, `GET /api/v2/tables[?table_manager=|?free=true]`); the table manager, the admin tables and the
result view's "Tische" render it from the shared `table-status` module. `/table/all`, `/table/free`, `/table/{id}`,
`TableInfo` and the snake_case `TableManagerTableInfo` are gone, and the "2.Tisch" rule is enforced by the backend.

Resolved: an update-event catalogue the compiler checks. The backend's `UpdateEventType` names every type and its
Topic (`OutboundService.pushUpdate` takes it), and `UpdateEventCatalogueTest` records it in
`expected/events/catalogue.json` and checks that each type has a recorded event. The clients' `UPDATE_EVENT_TYPES`
must equal that file, and each client's `reloads` is a `Record` over the types of its Topics, `[]` for a type it does
not render, so a new type fails the client tests and then the build until every client has decided about it (ADR 0003,
amended).

Resolved: one shared client package. `update-events`, `result-entry`, `match-state` and `table-status` live once in
`clients-shared/src/` and are imported as `@ttt/shared/...` through a tsconfig path and a vite alias; their imports of
`rxjs` and `@stomp/stompjs` resolve from the importing client's `node_modules` (tsconfig `paths`, vite `dedupe`), so
each client keeps its own lockfile. Every client's `npm test` runs the shared specs and `format:check` checks the
folder; admin-view's `npm run lint` lints it, and `Dockerfile-clients` copies it. npm workspaces were not used: one root
lockfile would have re-resolved the dependencies of all three clients.

Resolved: match lifecycle and playability decided in one place. `TournamentMatchRepository` loads by coarse
criteria only (`findAll`, `findById`, `findByTypeId`, `findAtTables`, `findByPlayers`); the domain decides which matches
are over (`MatchState.isOver`), which tables a match is at (`tableIds`), what the caller announces next
(`callToAnnounce`) and whether a match is playable (`isPlayableAgainst`, now also used by the repository instead of its
own query of blocking players). The 13 finders became 5, `JdbcTournamentMatchRepositoryIT` covers `findAtTables` and
`findByPlayers` (also through a double). `MatchService`'s 12 pass-through getters became `getMatches`, `getOpenMatches`
and `getPlayedMatches` (each optionally of one discipline), `getMatch`, `getMatchesToCall`, `getTypes` and
`getActiveTypes`; none takes a boolean. What loading coarsely costs: a transition loads the matches of its players in
full (with names, calls and disciplines) to find the affected disciplines, where one query of their disciplines did;
moving a knockout winner on loads the whole discipline to find the next match; a table manager's Table status loads
every match at a table, not only those at the manager's tables. `findAtTables` takes the blocking matches from the
matches it loaded, so it queries the matches at a table once.

Resolved: a Match read model instead of the serialized entity. The `/match` endpoints send `MatchDto`, an allow-list of
the fields the clients read; the deny-list mixin `TournamentMatchJson` is gone. The JSON lost mktt's flags
(`isPlayed`, `isPlaying`, `isKampflos`, `waitingList`), `isBlocking`, `playerCalls`, `requestedCallNumber`, the second
table, `typeId`, `groupId`, `nr`, `roundNumber` and the side players' `paid` (never read from the database); the client
models lost them too. What is at a Table stays in the Table status. `side1Id`/`side2Id` stay: result-view gives the
group standings' rows (`sideId`) their players through them.

Resolved: the table manager's match commands. `MatchCommands` (`tablemanager-view/src/app/table-list/match/`) posts
each command, shows its message when the backend rejects it and otherwise loads the own tables again, as only Undo
start did before. Its five commands replaced fifteen actions, eleven effects and `MatchService`; the `*Success` actions
were reduced nowhere. The table card's outputs are typed. Two commands of the same kind no longer cancel each other
(the effects used `switchMap`).

Open:
- **admin-view's table commands.** `table.actions.ts` (247 lines) has the same shape: ten commands, each three actions,
  an effect and a service method. Unlike the table manager's, its reducer handles some `*Success` actions: a lock, a
  result and a freed match change the tables before the reload. A command module like `MatchCommands` would have to keep
  that or reload instead. Low pain while few commands are added.
