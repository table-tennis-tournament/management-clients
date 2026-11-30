# management-clients

Table tennis tournament management: a backend and three single-page applications (SPAs) that run a tournament on a database prepared offline by the tournament tool mktt. The backend is a Kotlin/Spring Boot modular monolith with MariaDB; the clients are Angular 22 applications using [ngrx](https://ngrx.io/) for client-side state. Clients receive live updates over STOMP on a WebSocket and re-fetch what changed over REST.

## management-backend

The [management-backend](./management-backend/README.md) provides the REST API (under `/api/v2`), the live update events (STOMP on `/ttt-websocket`), PDF referee sheets and printing. It is a Spring Boot 4 application written in Kotlin and structured as a modular monolith with Spring Modulith.

## admin-view

The [admin-view](./admin-view/README.md) is designed to manage the tournament flow. You can assign matches to tables, call matches, enter results and manage players and settings. A queue lets the tournament run without interaction.

## result-view

The [result-view](./result-view/README.md) is designed to show current results of the tournament, including a live bracket view for the knockout stage, and the tables ("Tische") with the matches being played and the Second and Third calls. It updates on its own.

## tablemanager-view

The [tablemanager-view](./tablemanager-view/README.md) is designed to manage the tables of one table manager. You can start a match once its players have arrived, undo a start made by mistake, enter a result (set and match) and call the players again if they don't appear.

## backend (legacy)

The [backend](./backend/README.md) is the former Scala/Play backend. It is no longer built, tested or deployed; it stays in the repository as a reference for logic that is not migrated yet.

## Running the system

```bash
docker compose up -d --build
```

This starts MariaDB (seeded with `testdata/create-saturday.sql` and `create-sunday.sql`), a CUPS print server, the backend on port 8080 and the clients on port 80: `http://localhost/admin-view/`, `/result-view/` and `/tablemanager-view/`. All three clients ship in one nginx image built from `Dockerfile-clients`.

For development, start each client with `npm start` (admin-view on 4201, result-view on 4202, tablemanager-view on 4200); it proxies `/api/v2` and `/ttt-websocket` to the backend on 8080.

## Architecture Documentation

The documentation is published on GitHub Pages: **<https://table-tennis-tournament.github.io/management-clients/>** ([arc42 architecture](https://table-tennis-tournament.github.io/management-clients/arc42/architecture.html)), rebuilt on every push to `main` and by every release.

- **[arc42 Architecture](./docs/arc42/architecture.adoc)** - Architecture documentation with embedded C4 diagrams (context, container, component and dynamic)
- **[Architecture decisions](./docs/adr/)** - ADRs
- **[Glossary](./GLOSSARY.md)** - Canonical domain language of the system
- **[Specifications](./spec/README.md)** - Functional specifications per area

## Releasing

Run the **Release** workflow from the Actions tab on `main`; both inputs may stay empty. By default it releases the
current version without `-SNAPSHOT` (`8.1.0-SNAPSHOT` → `8.1.0`; a version without `-SNAPSHOT` is already released,
so `8.0.2-beta` → `8.0.3`) and continues with patch + 1 and `-SNAPSHOT` (`8.1.1-SNAPSHOT`). Enter a release version
(e.g. `9.0.0`, or `9.0.0-beta` for a prerelease) or a next version to override that. It

1. sets the version in the three clients, the backend and `deploy/` (`scripts/release/set-version.sh`) and tags the
   commit `v<version>`,
2. runs the backend tests and pushes `holzleube/ttt-clients:v<version>` and `holzleube/ttt-management:v<version>`,
3. publishes the documentation of the tag,
4. creates the GitHub release with generated notes, `docker-compose.yml` and the zipped `deploy/` folder,
5. pushes the release commit and a "prepare for next development iteration" commit to `main`.

`main` must accept pushes from `github-actions[bot]`. If a run fails before step 5, delete the tag
(`git push --delete origin v<version>`) and run it again.

## Licensing

This project is licensed under the Apache License 2.0. See the [LICENSE](./LICENSE) file for the full text.
