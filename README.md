# Veridex

**A MERN research workspace for tracing a conclusion back to its evidence.**

A study finds that tree-covered streets have cooler surfaces. Does that mean pedestrians breathe cooler air? The distinction matters. Veridex lets a researcher attach the original study to one point, raise the measurement objection, and cite a street-level study in response. When the evidence changes, the earlier conclusion stays available for comparison.

The name combines **verification** and **index**. Each point has a place in the argument and a path back to its sources.

[Run locally](#run-locally) · [Try the example](#try-the-example) · [Debate views](#prepare-for-a-debate) · [Architecture](#architecture) · [Tests](#testing-and-debugging) · [AI development experience](#ai-development-experience)

![Veridex showing a claim about urban trees, its counterclaim, a rebuttal and the points that need review](docs/arguments.png)

[Evidence list](docs/demo.png) · [Source map](docs/map.png) · [Research results](docs/research.png) · [Mobile view](docs/arguments-mobile.png)

## Run locally

Use **Node.js 24** and npm. Run these commands from the root of a fresh clone.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4178](http://127.0.0.1:4178). The first launch downloads MongoDB 7.0.30 and starts it locally. Allow time for the download. No database account, paid API key or separate MongoDB installation is required.

- **Storage.** MongoDB persists data in `.data/`. Downloaded binaries and model files live in `.cache/`. Git ignores both directories.
- **Configuration.** To use an existing MongoDB database, copy [.env.example](.env.example) to `.env` and set `MONGODB_URI` with a database name. Set `PORT` to change the port.
- **Restart.** Press Ctrl+C to stop. Run `npm start` to reuse the built client. After frontend edits, run `npm run dev` to rebuild and restart.
- **Optional models.** Run `npm run check:ai` while online to download and test the two local models before a demo. The core review workflow works without them.

See the [Windows setup and troubleshooting guide](docs/RUNBOOK.md) for startup issues.

## Try the example

An empty database opens the read-only **Example library**. Select **Urban trees reduce summer temperatures in cities** and choose **Save a copy**. You can edit the copy without changing the original.

1. **Inspect the evidence.** Switch from List to Map. Open a source to see its publication link, notes and the points that cite it.
2. **Test the reasoning.** Open Argument map and follow the objection about surface versus air temperature. Select an unanswered objection under Review checks. Choose Reply and link a relevant source.
3. **Investigate further.** Open Research. Edit the query and select Find sources. Inspect a publication before adding it. Check evidence compares the statement with saved excerpts or search snippets.
4. **Record a decision.** Save a conclusion with Review claim. Edit a cited source and change its note. The claim returns to In review, its citation remains linked, and History retains the previous conclusion.
5. **Export the result.** Export report downloads a text file containing the current conclusion, numbered arguments, passages, references and remaining review checks.

To investigate your own material, choose **New claim → Argument map → Extract points**. Paste text or import PDF, DOCX, DOC, TXT or Markdown. Rank sentences by relevance, select passages and review the suggested roles before saving. Veridex preserves the selected excerpts alongside your interpretation.

[Two-minute demo](docs/DEMO.md) · [Document and research guide](docs/RESEARCH.md)

## Prepare for a debate

Open **Debate** on a saved claim or example. Each view uses the same points and citations. Click a view name below to preview it.

| View | What to try with the urban trees example |
| --- | --- |
| [Flowchart](docs/debate-flowchart.png) | Follow the daytime cooling argument to its rebuttal. Switch branches to see why the nighttime objection needs a separate answer. |
| [Clashes](docs/debate-clashes.png) | Select **Unanswered only**. On a saved copy, draft a rebuttal or narrow your original claim. |
| [Matrix](docs/debate-matrix.png) | Select column 2 to identify the source about nighttime heat. Open a check mark to inspect the linked evidence. |
| [Radar](docs/debate-radar.png) | Expand **Replies** to find the objection without a direct rebuttal. Each percentage measures coverage. Even a complete case can be wrong. |
| [Timeline](docs/debate-timeline.png) | Choose 3, 5 or 8 minutes. Start the timer to rehearse the opening, each argument and the closing. |
| [Cue cards](docs/debate-cue-cards.png) | Enter **Focus mode** and use the arrow keys or Back and Next. Open citations as needed. Press Escape to close a dialog or leave focus mode. |

![Coverage radar showing four of five points cited and one of two objections answered](docs/debate-radar.png)

The timeline reserves 15% each for opening and closing, then divides the remaining time evenly among the points. Long outlines split into rehearsal passes. Until you add points, the timeline and cards can use saved sources. Changing views resets the rehearsal timer and card position. Edits to the case persist.

## Architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Client | React 19, Vite, JavaScript, CSS, SVG | Claim library, source comparison, argument tree, document preview and review history |
| API | Node.js 24, Express 5 | Validate requests, enforce reply and citation rules, and query public research providers |
| Storage | MongoDB, Mongoose | Save each investigation with its sources, points and prior conclusions |
| Local analysis | Transformers.js, MiniLM, MobileBERT | Rank related text and suggest whether passages support or challenge a statement |
| Verification | Node test runner, Supertest, Playwright | Exercise the API against a temporary database and test the built app in Edge |

**Why embed evidence in a claim?** A correction can update a source and archive the old conclusion in one MongoDB write. Points refer to stable source IDs, so correcting a title preserves its citations. The trade-off is that the application loads entire investigations. This fits small personal collections.

The API rejects circular replies, references to another claim’s sources and duplicate normalized URLs within a claim. A malformed batch of points leaves the investigation unchanged.

[Architecture diagrams and trade-offs](docs/ARCHITECTURE.md) · [API reference](docs/API.md) · [Source guide](docs/FILES.md)

## Testing and debugging

| Command | What it verifies |
| --- | --- |
| `npm test` | API and database behavior, sentence extraction, report structure and provider failure handling |
| `npm run verify` | Production build, automated suite and core browser workflow |
| `npm run verify:research` | Production build, local inference, document extraction, live research and saving a result |

The browser checks require Microsoft Edge. Tests use temporary MongoDB instances and ignore the application database URI. Live research needs an internet connection. [Testing guide](docs/TESTING.md)

A regression test covers source corrections. Deleting and re-adding a source would detach its citations. Editing it in place preserves its ID. The [integration tests](tests/api.test.js) verify that a real correction archives the review, a duplicate URL is rejected and resubmitting unchanged fields keeps the review intact.

## AI development experience

Codex assisted with implementation and debugging. These five examples link each change to a reproducible check and its observed outcome.

| Development task | How Codex helped | Automated check | Outcome |
| --- | --- | --- | --- |
| Preserve citations during corrections | Updated the existing MongoDB source in place and archived the prior conclusion when its evidence changed. | [API tests](tests/api.test.js) submitted a duplicate URL, an unchanged record and a real correction against a temporary database. | The duplicate returned 409. Only the correction reopened the review, and the point retained its original source ID. |
| Keep the argument tree consistent | Added rules for parent references, rebuttals and batch insertion. | [Integration tests](tests/api.test.js) tried to create a cycle, delete a parent with replies and save a batch containing one invalid point. | The API rejected all three operations. The invalid batch left the stored points and conclusion intact. |
| Recover from research outages | Traced an incorrect database error to Express middleware and preserved the research service’s error response. | [Provider and HTTP tests](tests/research.test.js) simulated a partial outage and then disconnected every provider. | Working providers still returned results. A total outage now returns HTTP 503 with retry guidance instead of the previous 500. |
| Extract passages for local analysis | Connected PDF and Word extraction to the passage editor, then added semantic ranking and stance suggestions. | [Browser checks](research-smoke.mjs) compared imported text with known phrases in PDF, DOCX and DOC files. [Model checks](server/check-ai.js) compared sample sentences with expected labels. | All three document formats yielded the expected text. The model distinguished supporting, challenging and unrelated examples. |
| Measure debate preparation | Derived radar values from citation links and direct rebuttals. | [Radar tests](tests/radar.test.js) compared the urban trees example with expected totals and covered repeated citations and empty inputs. | Four of five points had citations and one of two objections had a direct rebuttal. Empty categories displayed N/A. |

## Limitations and privacy

- This is a single-user application without authentication. Keep the server on localhost.
- Find sources sends the submitted query to Wikipedia, Crossref and Europe PMC. Keep private text out of the query. Analysis runs locally. Opening a publication contacts its website.
- Relevance and agreement are different. A highly relevant study can contradict the claim. The English-language models can misread context, and snippets may omit important qualifications. The reviewer writes the conclusion.
- Scanned PDFs require OCR before import. History records prior conclusions only. It does not preserve document snapshots. Deleting a claim removes its history.

[Security review](docs/SECURITY.md) · [Assessment checklist](docs/ASSESSMENT.md)
