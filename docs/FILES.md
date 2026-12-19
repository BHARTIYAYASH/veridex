# Source guide

Start with [the request walkthrough](ARCHITECTURE.md), then follow one click from the browser into the server. All paths below are relative to the repository root.

## Browser

- [index.html](../index.html) supplies the root element and JavaScript entry point.
- [src/main.jsx](../src/main.jsx) mounts React. App holds saved records, the current library, selection and dialog state. Library searches titles and filters by status. Workspace handles actions for the selected claim.
- [src/catalog.js](../src/catalog.js) defines five examples using the sources in [src/example.js](../src/example.js). The API imports this same catalog to save copies.
- [src/model.js](../src/model.js) defines category metadata, derives review status, formats hostnames, wraps fetch and downloads plain text reports.
- [src/Evidence.jsx](../src/Evidence.jsx) presents the selected evidence. [src/EvidenceMap.jsx](../src/EvidenceMap.jsx) groups the visible sources into colored SVG branches. A selection opens source details.
- [src/Editor.jsx](../src/Editor.jsx) handles dialogs. In App, submit picks a route and method. The save function waits for the server, reconciles the saved record with local state and reports failures.
- [src/Landscape.jsx](../src/Landscape.jsx) renders the decorative illustration. [src/style.css](../src/style.css) styles the workspace, with [src/map.css](../src/map.css) handling map layout and motion.

- [Reasoning.jsx](../src/Reasoning.jsx) renders the argument tree, checks and review history. [PointDialog.jsx](../src/PointDialog.jsx) collects responses and citations.
- [Debate.jsx](../src/Debate.jsx) switches between views, pairs objections and rebuttals, builds the citation matrix and handles cue cards. [DebateFlow.jsx](../src/DebateFlow.jsx) follows one path through the outline. [DebateTimeline.jsx](../src/DebateTimeline.jsx) allocates speaking time and runs the timer.
- [DebateRadar.jsx](../src/DebateRadar.jsx) draws coverage metrics from [radar.js](../src/radar.js). [Radar tests](../tests/radar.test.js) cover missing denominators, repeated citations and unanswered objections.
- [Passage.jsx](../src/Passage.jsx) previews text locally. [extract.js](../src/extract.js) splits sentences and suggests editable roles.
- [shared/argument.js](../shared/argument.js) defines the point types and derives numbered rows and review checks.

## Server

- [server/start.js](../server/start.js) waits for the database before opening the listener. Shutdown handlers close the server and release database resources.
- [server/db.js](../server/db.js) exports connect(test). Normal mode uses MONGODB_URI if set, otherwise starts a real local MongoDB process with persistent files. Test mode ignores the configured URI and uses temporary storage. The returned cleanup function disconnects Mongoose and stops any process it started.
- [server/app.js](../server/app.js) exports the Express app separately from the listener so tests can import it.
- [claim.js](../server/claim.js) defines the schemas, review archive and ID remapping for example copies.
- [points.js](../server/points.js) validates relationships and saves point mutations. [validation.js](../server/validation.js) provides shared request checks.

| Server code | Responsibility |
| --- | --- |
| field | Creates reusable required, trimmed text definitions with length limits. |
| check | Throws an HTTP error if a business rule fails. |
| read | Extracts and trims text, checking type and required values. |
| Claim collection handlers | List claims, create a claim or copy a catalog entry. |
| Claim lookup middleware | Checks the ID and attaches the matching document to the request. |
| Claim mutation handlers | Edit title, save a review or delete the claim. |
| Source handlers | Validate and append a link or remove an embedded source by ID. |
| Fallback and error middleware | Handle unknown API routes, serve built files and translate errors into JSON responses. |

## Verification and setup

- [tests/api.test.js](../tests/api.test.js) uses Node tests and Supertest for persistence, deletion, review rules, duplicate URLs and invalid input. Run npm test.
- [smoke.mjs](../smoke.mjs) starts an isolated test server, drives a browser with Playwright. It checks review persistence, switches views and verifies removal. Running node smoke.mjs after npm run build exercises the app. See [the example](demo.png) and [the map](map.png).
- [package.json](../package.json) defines scripts and dependencies. [package-lock.json](../package-lock.json) pins the dependency tree for npm ci.
- [.env.example](../.env.example) documents optional configuration. [.gitignore](../.gitignore) keeps local data, binaries, installed dependencies, build output and private configuration out of version control.
- [README.md](../README.md) covers installation and the demonstration. [CODE0.md](../CODE0.md) separates proposed extension activities from actual verification records.

## Research

[Research.jsx](../src/Research.jsx) renders search and fact checks. [review.js](../src/review.js) builds the check material and report. [documents.js](../src/documents.js) reads documents. [research.js](../server/research.js) queries the public providers. [inference.js](../server/inference.js) runs the two local models. [legacy.js](../server/legacy.js) starts a worker for legacy binary Word input.
