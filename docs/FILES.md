# Source guide

Start with [the request walkthrough](ARCHITECTURE.md), then follow one click from the browser into the server. All paths below are relative to the repository root.

## Browser

- [index.html](../index.html) supplies the root element and JavaScript entry point.
- [src/main.jsx](../src/main.jsx) contains the React components and request helper. Read the functions below in order for a form submission.
- [src/style.css](../src/style.css) controls the workspace layout, controls, evidence categories, dialog and responsive presentation.

| Function | Responsibility |
| --- | --- |
| App | Owns claims, selection, search text, status filter, dialog mode, loading state and error text. Its effect retrieves the initial list. |
| show | Clears an old message and changes the active editor. |
| Editor | Renders fields for the current action and passes form values to the parent. |
| submit | Selects the endpoint and HTTP method for a new claim, source or update. |
| save | Sends the mutation, reconciles the returned record or deletion with local state and handles errors. |
| api | Wraps fetch, serializes JSON, handles 204 responses without a body and raises server errors. |
| status | Calculates the label from the conclusion and source count. |
| Evidence | Switches between a list and grouped map. Sends removal requests through the parent callback. |

## Server

- [server/start.js](../server/start.js) waits for the database before opening the listener. Shutdown handlers close the server and release database resources.
- [server/db.js](../server/db.js) exports connect(test). Normal mode uses MONGODB_URI if set, otherwise starts a real local MongoDB process with persistent files. Test mode ignores the configured URI and uses temporary storage. The returned cleanup function disconnects Mongoose and stops any process it started.
- [server/app.js](../server/app.js) exports the Express app separately from the listener so tests can import it. The evidence schema defines source fields. The Claim model wraps the parent schema and supplies database operations.

| Server code | Responsibility |
| --- | --- |
| field | Creates reusable required, trimmed text definitions with length limits. |
| check | Throws an HTTP error if a business rule fails. |
| read | Extracts and trims text, checking type and required values. |
| Claim collection handlers | List claims or create a claim. |
| Claim lookup middleware | Checks the ID and attaches the matching document to the request. |
| Claim mutation handlers | Edit title, save a review or delete the claim. |
| Source handlers | Validate and append a link or remove an embedded source by ID. |
| Fallback and error middleware | Handle unknown API routes, serve built files and translate errors into JSON responses. |

## Verification and setup

- [tests/api.test.js](../tests/api.test.js) uses Node tests and Supertest for persistence, deletion, review rules, duplicate URLs and invalid input. Run npm test.
- [smoke.mjs](../smoke.mjs) starts an isolated test server, seeds fictional data and drives a browser with Playwright. It checks review persistence, switches views and verifies removal. Running node smoke.mjs after npm run build regenerates [demo.png](demo.png).
- [package.json](../package.json) defines scripts and dependencies. [package-lock.json](../package-lock.json) pins the dependency tree for npm ci.
- [.env.example](../.env.example) documents optional configuration. [.gitignore](../.gitignore) keeps local data, binaries, installed dependencies, build output and private configuration out of version control.
- [README.md](../README.md) covers installation and the demonstration. [CODE0.md](../CODE0.md) separates proposed extension activities from actual verification records.

