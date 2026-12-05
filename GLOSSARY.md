This glossary defines the canonical domain language of the Table Tennis Tournament Management System. It is the single source of truth for terminology used across the architecture documentation, the user interfaces and the codebase. Terms marked *deprecated* remain in the code but must not be used in new documentation or communication.

**Core concepts**

**Tournament** — a single table tennis event. One running backend instance manages exactly one tournament.

**Player** — a person registered for a tournament. A player has a TTR rating, belongs to a Club and is registered for one or more disciplines. A player is also the person who reads live results in the Result View.

**Active player** — a player whose registration is active and who therefore takes part in the tournament. An inactive player is retained in the system but excluded from play.

**Club** — the organization a player belongs to.

**TTR** — the official table tennis ranking used for players in Germany.

**Discipline** — a competition category within the tournament, for example "Herren A" or "Damen D 0-1500". Each discipline has a *kind* (Singles or Doubles) plus attributes such as a TTR range, an age range, a playing system and a knockout size. A discipline is stored in the `type` table. It may have a *short name* for places with little room, such as the table cards.

**Singles** — a playing format in which a Side consists of one Player.

**Doubles** — a playing format in which a Side consists of two Players (a Double).

**Double** — a specific pairing of two Players that forms one Side in a doubles match. Stored in the `doubles` table.

**Side** — one of the two competitors in a match. A Side is one Player (Singles) or one Double (Doubles). *Deprecated: "team".*

**Match structure**

**Match** — an encounter between two Sides. A match is won by the first Side to win three Sets (best of five).

**Set** — a subunit of a match. A set is won by the first Side to reach eleven Points; from 10:10 a lead of two points is required. *Deprecated: "game".*

**Point** — the atomic scoring unit within a set. *Deprecated: "ball".*

**Result** — the recorded outcome of a match: the set scores and the winning Side.

**Tournament flow**

**Group** — a round-robin group of players within a discipline. A group stage is played first; its results determine the knockout placement.

**Knockout stage** — the elimination bracket of a discipline, played after the group stage. Represented in the data by the reserved group identifier `999`. The winner of a knockout match, played or Walkover, moves on into its Side of the next match of the bracket.

**Stage** — where a match sits within its discipline: either the Group stage (Gruppenspiel) or a specific Knockout stage (Final, Semi-final, Quarter-final, Round of 16, Rounds 0–3, Third-place match, Placement matches, Top48/ER rounds). Stored in the `matchtype` table. In the knockout stage, the round number identifies the round within the bracket.

**Queue** — the ordered waiting list of matches used to let the tournament run without manual interaction. Matches in the queue are put on a table automatically as tables become free; they are started there once their players have arrived. *Deprecated code name: "MatchList".*

**Call** — the announcement of a match and its players at the caller desk. A match at a table is due for its first call; announcing it makes the match Called. **Second call** and **Third call** are repeat announcements for single players who have not appeared: the table manager requests one for the missing players, the caller announces it. Each player of a match has their own call count; the match's call is the highest of them. The time since the first call shows how long the players have been waited for.

**Infrastructure**

**Table** — a physical table tennis table on which matches are played.

**Table status** — a Table with what is happening at it: the match being played there, if any, and the matches waiting there (also as their second table), with their results and their players' calls. The table manager, the administrator's tables and the result view's "Tische" all show it.

**Locked table** — a table that is blocked from any match assignment, neither automatic nor manual.

**Table group** — a named set of tables.

**Match state lifecycle**

The lifecycle of a Match is expressed through its state:

**Open** — the match has been created but is neither in the queue nor played.

**In Queue** — the match has been placed in the Queue.

**At Table** — the match is assigned to a table but has not started.

**Called** — the first call for the match has been announced.

**Second call** / **Third call** — a repeat call has been announced for a player who has not appeared. Usually the administrator ends the match as a Walkover after the Third call, but may do so at any time.

**Take back** — returning a match from its Table to Open. Only the administrator takes a match back. *Deprecated: "stop".*

**Started** — the match is being played. The table manager starts a match once every player of both Sides has arrived at the table; a call still waiting for them is then no longer needed.

**Undo start** — the table manager's "Zurück": returning a Started match to its table as if it had not been started, for example after starting the wrong match of a group. Its calls stay as they were; it is possible only while no Set has been entered.

**Completed** — the result has been entered and the match is finished.

**Finished** — the match has been played and freed at its table ("Frei"), but its result is entered later, in the administrator's result list. Entering the result completes it.

**Walkover** — the match is not played at all ("kampflos") because a Side did not appear after its calls; the Side that was there wins it without playing, counted as 3:0 Sets and 33:0 Points. When neither Side appears, the administrator still names a winner. Like Completed, it is a terminal state.

**Second table** — a group of at least four players may play its matches on two tables ("2.Tisch"). Its upcoming matches then wait at both tables; a match is started at one of them and leaves the other. The table manager starts each match at the right table. **Remove** ("Entfernen") takes a match that waits at two tables off one of them; it keeps waiting at the other.

The lifecycle state is represented in code by `MatchState`, whose values are `Open`, `InQueue`, `OnTable` (At Table), `Started`, `Completed`, `Finished` and `Walkover`. The calls are not states: every Match DTO carries `callNumber` next to `state` (0 = not called yet, 1 = Called, 2 = Second call, 3 = Third call; the highest call of its players). Clients ask the questions in `clients-shared/src/match-state/match-state.ts` (`isWaiting`, `isAtTable`, `isBeingPlayed`, `isFinished`, `isWalkover`, `isOver`, `callNumber`, …) instead of comparing state names. The legacy names `InWaitingList`, `Callable`, `SecondCall` and `ThirdCall` are gone.

**Live updates**

**Update event** — a short notification that something in the tournament changed, for example that a match was completed. It does not carry the full data; each client fetches the current state it needs itself. *Deprecated: "snapshot" (full state pushed to clients).*

**Topic** — a named channel for update events about one functional area. The topics are Matches (match lifecycle and results), Tables (table assignment and locking), Queue (the ordered waiting list), Players (registration and payment) and Settings (discipline colors and automation switches). A client listens only to the topics its view needs.

**Scope** — the part of the tournament an update event refers to, such as a discipline, a table or a single match. A client uses the scope to ignore events that do not concern what it currently displays.

**Resynchronization** — a client reloading the complete state it displays after it may have missed update events, for example after its connection dropped and was re-established.

**External systems**

**click-TT** — the external registration and ranking platform that provides player and discipline data. Data is imported offline; there is no runtime integration.

**mktt** — the legacy tool that imports data from click-TT, creates the tournament database and sets up the groups and the knockout system. It runs offline before the tournament manager is used.
