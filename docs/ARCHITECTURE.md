# How Veridex works

Veridex helps one researcher compare evidence and write a conclusion. The researcher decides what a source means. The application neither fetches articles nor assigns a truth score. The example library uses real publications with short editorial summaries. A claim in this library is a prompt for investigation.

## From sample to saved claim

If the initial GET returns an empty list, React shows the read-only catalog in `src/catalog.js`. Browsing it writes nothing. **Save a copy** sends a catalog key to the server. The server reads its own catalog, copies the title, conclusion and source fields, and lets MongoDB and Mongoose assign new identifiers. The browser switches to the saved claim. Duplicating the sample costs storage but keeps edits independent.

## Follow one request

1. React loads the workspace with GET /api/claims. The database sorts records by most recently updated. Search, status filtering and counts run in the browser.
2. On a saved claim, choose Add evidence. The editor collects a title, URL, relationship and optional note. The browser serializes the form to JSON and sends POST /api/claims/:id/sources.
3. Express accepts 16 KiB of JSON by default and 128 KiB for point batches and local model requests. The binary Word endpoint allows 10 MiB. Middleware validates the identifier, loads the claim and makes it available to the route. Bad identifiers return 400 and absent claims return 404.
4. The route checks required text, parses a web URL, rejects embedded credentials and removes the fragment. It compares the normalized link against this claim’s existing evidence. A repeated link returns 409. Query strings remain significant, so tracking parameters can produce apparent duplicates.
5. The route appends an embedded source and clears the conclusion. Mongoose validates lengths and permitted categories before saving. MongoDB applies the document write atomically, so readers see the evidence and review state change together.
6. Express returns the updated claim with 201. React incorporates the server response and recalculates status. On failure the UI shows a message. Reloading fetches the stored version again.

## State and ownership

A claim owns its title, conclusion, timestamps, sources, points and prior conclusions. Each source has its own identifier for deletion. Removing a claim removes the array with it. There are no separate user, session or audit collections.

| Sources or points | Conclusion | Display status |
| --- | --- | --- |
| Empty | Empty | Draft |
| Present | Empty | In review |
| Present | Nonempty | Reviewed |

A conclusion requires evidence. Clearing a conclusion reopens review. Changing a title, source or argument archives any active conclusion and reopens review. A claim returns to Draft only when both sources and points are empty. The most recent 20 earlier conclusions retain their title, reason and archival time. Use as draft prefills the review editor without changing the database.

## Reasoning and provenance

Points are embedded in the claim as a flat list. A parent ID represents a reply. Source IDs link several points to one source without copying it. The server validates links within the same claim and rejects cycles and parent deletion while replies exist. Removing a source updates all affected references in the same document. Excerpts remain available. The example-copy routine assigns fresh identifiers and translates every internal link.

The outline traverses this list in parent-first order and assigns display numbers. Numbers can change after edits. Persisted IDs stay stable. The tree, review checks and report use the same traversal. A counterclaim counts as answered only when it has a direct rebuttal. This records the presence of a response, not its quality. A user must confirm possible fallacies.

The browser uses sentence segmentation and small English keyword rules for the initial preview. This avoids API keys and sending raw files to a model. It misses implicit objections and can suggest wrong labels, so the user selects and edits each point before saving.

## Research boundary

The React Research tab retains the search while switching views and discards stale saved-evidence results after a claim revision. The Express server queries three fixed public endpoints only on request. Failed providers do not erase successful responses. Only explicitly saved results enter MongoDB.

The Node process caches a MiniLM encoder and a MobileBERT classifier. One analysis runs at a time to bound CPU use. Ranking and stance are separate operations. Long or uncertain pairs can remain unclear. PDF and DOCX extraction runs in the browser. DOC parsing uses an isolated Node worker with a timeout. See [research details](RESEARCH.md).

## Decisions and alternatives

- **Embedded evidence.** One read gets the complete investigation. A separate collection would help with large source libraries shared across claims, at the cost of coordinating updates and cleanup.
- **Concurrent writes.** Mongoose checks the version on document saves. Two handlers saving the same loaded version can produce a 409. This protection does not detect every stale browser edit because a subsequent request can load a newer version. Client version checks would be appropriate for collaboration.
- **One origin.** Express serves Vite output and the API together. This simplifies setup but frontend edits require rebuilding. A Vite development server with an API proxy could enable hot reload.
- **Small datasets.** Client filtering and grouped evidence views avoid additional requests. For larger workspaces use server pagination, indexed queries and aggregated totals.
- **Local access.** Loopback binding keeps the HTTP listener on the host. Anyone with local access to the endpoint can change records. Introduce authentication and per-claim authorization before shared hosting. A public source repository does not require publishing a live database.

## Technical glossary

| Term | Meaning here |
| --- | --- |
| MERN | MongoDB stores documents, Express routes requests, React renders screens and Node.js runs server JavaScript. |
| REST | Resource URLs identify claims and sources. HTTP methods express the requested operation. |
| Middleware | Express code that inspects a request before passing it to the next handler. |
| ODM | Mongoose maps JavaScript objects to database documents and enforces schema rules on saves. |
| ObjectId | MongoDB identifier used in URLs to select a particular record. |
| Atomic write | A single document update succeeds or fails as a unit. |
| Optimistic concurrency | A version check detects conflicting saves without locking a record while someone edits it. |
| Derived state | A value calculated from existing data, such as the status shown above. |
| WiredTiger | MongoDB storage engine used for the local data files. |
