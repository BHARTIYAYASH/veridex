# Verification guide

## Choose a verification path

| Command | What it checks | Requirements |
| --- | --- | --- |
| `npm test` | API, database, parser, argument structure and provider error handling | Node 24 and a MongoDB binary download on first use |
| `npm run verify` | Build, test suite and main browser workflow | Microsoft Edge. No live searches or AI model downloads |
| `npm run verify:research` | Build, local inference, document import and live provider search | Microsoft Edge, network access and local model cache space |

Each command stops at its first failing step. A public provider outage can affect the live check. It should not prevent the core workflow from passing.

## Debate checks

`npm run verify` opens the six Debate views at 1440, 390 and 320 pixels and checks for page overflow. The desktop interaction checks switch a branch, filter open objections, inspect a source, expand a radar gap, start and reset the timer and navigate cue cards. They also check that Escape closes a source dialog before it exits focus mode.

After a build, run `node smoke.mjs --capture-debate` to refresh the six debate screenshots. The separate `--capture` flag updates the main workspace screenshots.

## Database and application checks

Run `npm ci` and `npm test` from the repository root. The Node test runner uses Supertest against Express and a temporary MongoDB instance. The first run may need network access to download MongoDB. The tests use an isolated database and clear its claims between cases.

| Workflow | Verification | Expected result |
| --- | --- | --- |
| Claim lifecycle | Automated API | Trim title, edit, list, delete, retry deletion. The database is empty and the retry returns 404. |
| Review | Automated API | Reject conclusions without evidence. Adding or removing a source archives a prior conclusion. |
| Duplicate sources | Automated API | Host case and fragment differences yield 409 within one claim. Another claim can reuse the URL. |
| Validation | Automated API | Bad IDs, invalid titles, disallowed URLs and unknown evidence kinds return 400 without altering stored data. |
| Example copies | Automated API | Check catalog content, new IDs and rejection of unknown keys. |
| Report | Automated text and download checks plus manual review | Export a claim and compare the downloaded text with the title, conclusion and complete source list. |
| Library | Manual | Create two claims, add evidence to one and review it. Search and filter by status, then clear filters and check counts. |
| Evidence map | Manual | Add one source per kind. Switch views and compare titles and links. |
| Persistence | Manual | Restart the app and reload the page. Saved claims and sources should remain. |

For manual checks run `npm run dev`, open the URL printed by the server and use disposable claims. Delete them afterward. Record observed results separately.

The API suite does not establish browser accessibility, behavior under load, or persistence across production restarts. URLs are checked for syntax only. A source's credibility is up to the reviewer.


## Argument and review checks

Run `npm test` for the database cases and the isolated parser, outline and report tests. Run `npm run build` then `node smoke.mjs` for the browser workflow. By default, both browser scripts leave the tracked screenshots unchanged. To refresh the core screenshots, run `node smoke.mjs --capture`. Run `node research-smoke.mjs --capture` for the live research screenshot. Review the image changes before committing.

| Regression | Expected result |
| --- | --- |
| A late copy response could close a newer draft | Hold the copy response, type a title in New claim, then release the response. The title stays in the editor and the saved copy appears in the workspace. |
| A research outage appeared as a database failure | Simulate failures from all three providers. The API returns 503 and a retry message without exposing provider diagnostics. |
| Fixing a citation used to require deleting it | Edit a source title from a point. Every reference updates without changing the source ID. |
| Losing the prior decision when new evidence arrives | Remove a source after review. The conclusion moves into History. Use as draft restores it to the editor. |
| A copied study might refer to the original IDs | Each copy has its own parent and source IDs. |
| Removing a parent could leave dangling replies | The UI disables deletion. The server returns 409 until replies move or are removed. |
| A malformed item might leave a partial batch | A 400 response leaves the entire document and active conclusion unchanged. |
| Automatic role suggestions can misread a passage | Load a Markdown file. Edit a suggested point and reload. Its original sentence remains visible. |
| An unanswered counterclaim needs a specific reply | Add a rebuttal under that counterclaim and check the unanswered count drops. |

## Additional automated checks

The local browser boundary test checks host and origin rejection, security headers, malformed JSON, the default 16 KiB limit and object input. See SECURITY.md. Run npm run build and node smoke.mjs to exercise the React workflow in headless Microsoft Edge.

## Research

Run `npm run check:ai` for a local inference check. Run `node research-smoke.mjs` after building for live provider search, document extraction, analysis, saving and reload. See [the research guide](RESEARCH.md) for the optional DOC fixture and network requirements.
