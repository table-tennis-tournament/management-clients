# Tournament Registration Software Specifications

This folder contains the functional specifications for the tournament registration and management software.

## Contents

1.  [**Player Management**](01_players.md) - Player registration, active status, paid status, and doubles formation.
2.  [**Discipline Management**](02_disciplines.md) - Discipline types, group phases, KO-systems, and rules.
3.  [**Table Management**](03_tables.md) - Physical table management and match assignment.
4.  [**Match Lifecycle**](04_matches.md) - Match states (Open to Finished), player calling, and result entry.
5.  [**Reporting and Printing**](05_reporting.md) - Referee sheets and printing; winning documents (Urkunden) stay with mktt.
6.  [**Real-time Updates**](06_live_updates.md) - WebSockets, Table Manager App, and Public Result View.
7.  [**Backend Modular Monolith**](07_backend_modular_monolith.md) - The Kotlin/Spring Boot backend: modules, onion architecture, persistence, event flow, and the migration log.

## Architecture Overview

The software consists of a Kotlin/Spring Boot backend (`management-backend`) and three Angular frontend clients. Tournament data (players, disciplines, groups and matches) is prepared offline in mktt. Every API section lists the endpoints under the backend's `/api/v2` prefix.
- **Admin View**: Central management interface for tournament directors.
- **Table Manager**: Specialized interface for referees at the tables to manage matches and enter results.
- **Result View**: Public-facing display for live results and upcoming matches.

## Missing values

The backend sends every field of a response, a missing value as `null`, never by leaving the field out. Where the API
has a value it sends one: ids are always set, names mktt leaves empty (players, clubs, disciplines, stages) are `""`,
counts such as `callNumber` and `requestedCallNumber` are `0` when there is nothing to count, and lists are empty.

`null` means "not yet" or "not applicable": a match's `startTime`, `firstCallTime`, `tableId` and `tableNumber` (not at
a table), `secondTableId` and `secondTableNumber`, `side1Id` and `side2Id` (a knockout Side not decided yet), `result`
(no result yet), `playGroup` (a knockout match) and `matchType` (a group match); a player's `ttr`, `club` and `sex`; a
queue entry's `asGroup`. A table's `number` is `null` only when mktt's table name is not a number. The clients model
these fields as `T | null` and every other field as required.
