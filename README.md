# Veridex

Veridex is a personal research workspace for checking a claim against multiple sources. It keeps conflicting evidence visible and records the reasoning behind a review. A human writes each conclusion. Source counts do not establish truth.

![Mapped objections and linked research](docs/arguments.png)

## Research and fact-checking

Open **Research → Find sources** to search Wikipedia, Crossref and Europe PMC together. Check the editable query before submitting it. **Check evidence** compares a short statement with saved notes, linked passages or web results. Open the publication to verify the match. A model suggestion is not a truth verdict.

For document analysis, save a claim, choose **Argument map → Extract points**, and import a PDF, Word document, TXT or Markdown file. Review sentences, rank by relevance, select passages and analyze them before saving. The original file is not stored.

No paid keys are needed. MiniLM and MobileBERT run on the local Node CPU. First use downloads model files. Run `npm run check:ai` to prepare them before a demo. The [research guide](docs/RESEARCH.md) covers privacy, limits, providers and tests.

![Research workspace](docs/research.png)

## Try the argument map

Open **Example library**, choose the urban tree study, and select **Argument map**. Point 1 cites a satellite study. Its counterclaim asks whether cooler surfaces mean cooler air. The rebuttal cites a separate street-level study. Select a citation to inspect its source. The open nighttime objection shows where the argument still needs work.

1. Save a copy, then open **Argument map** in the saved investigation.
2. Choose **Extract points**. Paste text or load a UTF-8 text or Markdown file. Select a source and review the suggested roles before adding sentences. Only chosen passages and your edits are stored.
3. Use **Reply** to answer a counterclaim. A rebuttal must point to a counterclaim. Inspect missing citations and possible reasoning errors in **Review checks**.
4. Save a conclusion. A later change to a point or source reopens the review. Use **History** to compare prior decisions and start a new draft.
5. Export a text report with numbered arguments, original excerpts, linked references and open checks.

[Evidence workspace](docs/demo.png) · [Source map](docs/map.png) · [Mobile argument map](docs/arguments-mobile.png) · [Assessment checklist](docs/ASSESSMENT.md)

## Run locally

Use Node.js 24 with npm. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open [the workspace](http://127.0.0.1:4178). The dev command builds the React client and starts Express. Restart it after editing the client. Alternatively run `npm run build` then `npm start`. Stop with Ctrl+C.

No account or API keys are needed. By default the first launch downloads MongoDB 7.0.30 into `.cache/` and starts a local MongoDB process with persistent WiredTiger data in `.data/`. Allow network access for the download. To use an existing MongoDB instead, copy `.env.example` to `.env`, uncomment `MONGODB_URI` and set a connection string including the database name. Set `PORT` to change the HTTP port. Keep credentials out of Git.

## Explore a sample

An empty database opens the read-only **Example library**. The first investigation compares six sources on urban trees and summer temperatures. Open any source for its notes, or switch to the map and select a branch. The category labels reflect editorial judgments.

![Evidence map for the urban trees investigation](docs/map.png)

**Save a copy** creates a separate MongoDB document in **My workspace**. Edit the copy without changing the library. Press `/` to search titles. **Export report** downloads a plain text file with the selected claim, its conclusion and all sources.

## Start your own investigation

1. Create a claim such as “The library opens on Sundays.” It starts as a draft.
2. Add a source with a title, HTTP(S) link and optional notes. Choose Supports, Challenges or Context. The first source moves the claim into review.
3. Add a conflicting source. Switch between the evidence list and map to compare the accounts.
4. Record a conclusion using Review claim. Filter by Reviewed, search for the title and refresh to verify persistence.
5. Edit the claim or change its evidence. Veridex moves the previous conclusion into History so you can revisit the decision. Deleting a claim removes all embedded evidence.

## Implementation

- React and Vite render the workspace in `src/main.jsx`. The client uses `src/model.js` for requests, review status and report export. React renders the evidence map as SVG. The server and the browser read the same example catalog.
- Node.js and Express serve the built client and REST API. `server/start.js` binds to loopback. `server/db.js` manages the MongoDB connection.
- `server/app.js` mounts the routes. `server/claim.js` defines the Mongoose schemas. Each claim embeds its sources so a source mutation and conclusion reset can be saved together. Optimistic concurrency detects overlapping document saves.

| Endpoint | Operations |
| --- | --- |
| /api/claims | GET list, POST create |
| /api/claims/examples/:key | POST a new copy of a built-in investigation |
| /api/claims/:id | PATCH title or conclusion, DELETE claim |
| /api/claims/:id/sources | POST evidence |
| /api/claims/:id/sources/:sid | PUT a correction or DELETE evidence |
| /api/claims/:id/points | POST a batch of points |
| /api/claims/:id/points/:pid | PUT a point or DELETE a leaf |

Invalid input returns 400, missing records 404 and duplicate sources 409. The server normalizes URLs and strips fragments before comparison within a claim.

## Testing and limitations

Run `npm test` for Node test runner and Supertest integration checks against an isolated MongoDB process. The tests require a local MongoDB binary download on first use even when the app uses an external database. Use the walkthrough above for a manual browser check. Try adding the same URL with a different fragment and confirm that the source count stays unchanged.

This is a single-user local tool without authentication. Keep it on localhost. It loads the full collection and is intended for small investigations. Sources come from the library or the user and their contents are never automatically verified. Open a source and choose Edit source to correct it without losing citations. History preserves the last 20 prior conclusions per claim. It cannot reconstruct past source lists or restore deleted claims. English keyword cues and optional local AI can both misclassify sentences. The evidence check compares text rather than validating entire publications. Scanned PDFs require separate OCR.

For the browser walkthrough, install Microsoft Edge, run `npm run build`, then `node smoke.mjs`. The script uses a disposable database.

## AI development experience

Codex assisted with the implementation, redesign, tests and documentation. Code0 extension activities are pending. The [Code0 guide](CODE0.md) contains four proposed tasks and a place to record independent checks.

## Documentation index

Start with the [project planner](docs/PLAN.md). It connects the guides to the files and lists the checks for each stage.

- [Installation and troubleshooting](docs/RUNBOOK.md) and [demo and interview questions](docs/DEMO.md)
- [Architecture and trade-offs](docs/ARCHITECTURE.md) and [file and function map](docs/FILES.md)
- [API reference](docs/API.md) and [testing guide](docs/TESTING.md)
- [Security review](docs/SECURITY.md) and [submission checklist](docs/SUBMISSION.md)
