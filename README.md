# Veridex

Veridex is a personal research workspace for checking a claim against multiple sources. It keeps conflicting evidence visible and records the reasoning behind a review. A human writes each conclusion. Source counts do not establish truth.

![Veridex investigation workspace](docs/demo.png)

## Run locally

Use Node.js 24 with npm. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open [the workspace](http://127.0.0.1:4178). The dev command builds the React client and starts Express. Restart it after editing the client. Alternatively run `npm run build` then `npm start`. Stop with Ctrl+C.

No account or API keys are needed. By default the first launch downloads MongoDB 7.0.30 into `.cache/` and starts a local MongoDB process with persistent WiredTiger data in `.data/`. Allow network access for the download. To use an existing MongoDB instead, copy `.env.example` to `.env`, uncomment `MONGODB_URI` and set a connection string including the database name. Set `PORT` to change the HTTP port. Keep credentials out of Git.

## Walkthrough

1. Create a claim such as “The library opens on Sundays.” It starts as a draft.
2. Add a source with a title, HTTP(S) link and optional notes. Choose Supports, Challenges or Context. The first source moves the claim into review.
3. Add a conflicting source. Switch between the evidence list and map to compare the accounts.
4. Record a conclusion using Review claim. Filter by Reviewed, search for the title and refresh to verify persistence.
5. Edit the claim or change its evidence. Veridex clears the previous conclusion so you can revisit the decision. Deleting a claim removes all embedded evidence.

## Implementation

- React and Vite render the workspace in `src/main.jsx`. The client uses fetch for JSON requests and derives status and totals from saved claims.
- Node.js and Express serve the built client and REST API. `server/start.js` binds to loopback. `server/db.js` manages the MongoDB connection.
- `server/app.js` defines the Mongoose schema and routes. Each claim embeds its sources so a source mutation and conclusion reset can be saved together. Optimistic concurrency detects overlapping document saves.

| Endpoint | Operations |
| --- | --- |
| /api/claims | GET list, POST create |
| /api/claims/:id | PATCH title or conclusion, DELETE claim |
| /api/claims/:id/sources | POST evidence |
| /api/claims/:id/sources/:sid | DELETE evidence |

Invalid input returns 400, missing records 404 and duplicate sources 409. The server normalizes URLs and strips fragments before comparison within a claim.

## Testing and limitations

Run `npm test` for Node test runner and Supertest integration checks against an isolated MongoDB process. The tests require a local MongoDB binary download on first use even when the app uses an external database. Use the walkthrough above for a manual browser check. Try adding the same URL with a different fragment and confirm that the source count stays unchanged.

This is a single-user local tool without authentication. Keep it on localhost. It loads the full collection and is intended for small investigations. Sources are user supplied and their contents are never automatically verified. Correct a source by removing and re-adding it. There is no review history.

## AI development experience

Codex assisted with the initial implementation, tests and documentation. [Code0 activity log and prompts](CODE0.md) track the separate extension work. Code0 activities are pending independent verification and documentation.

For a browser check, install Microsoft Edge, run npm run build and then node smoke.mjs. This uses a disposable database and regenerates docs/demo.png.


## Documentation index

Start with the [project planner](docs/PLAN.md). It connects the guides to the files and lists the checks for each stage.

- [Installation and troubleshooting](docs/RUNBOOK.md) and [demo and interview questions](docs/DEMO.md)
- [Architecture and trade-offs](docs/ARCHITECTURE.md) and [file and function map](docs/FILES.md)
- [API reference](docs/API.md) and [testing guide](docs/TESTING.md)
- [Security review](docs/SECURITY.md) and [submission checklist](docs/SUBMISSION.md)
