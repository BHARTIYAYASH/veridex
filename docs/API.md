# Veridex HTTP API

Use `http://127.0.0.1:4178/api/claims` as the base URL. Send JSON with `Content-Type: application/json` and a default maximum body size of 16 KiB (128 KiB for point batches and model requests). The workspace is local and has no authentication.

| Method | Relative path | Request | Success |
| --- | --- | --- | --- |
| GET | base | None | 200, array of claims ordered by most recently updated |
| POST | base | `{"title":"Does shade reduce surface temperature?"}` | 201, new claim |
| POST | /examples/:key | None | 201, independent copy of a catalog example |
| PATCH | /:id | `{"title":"Does shade cool pavement?"}` | 200, renamed claim with conclusion cleared |
| POST | /:id/sources | `{"title":"Field notes","url":"https://example.org/data","kind":"Supports","note":"Two sites"}` | 201, updated claim |
| PATCH | /:id | `{"conclusion":"More samples needed."}` | 200, updated claim |
| DELETE | /:id/sources/:sid | None | 200, updated claim |
| DELETE | /:id | None | 204, empty body |

The catalog accepts `sample`, `canopy`, `night`, `satellite` and `parks`. Unknown keys return 404. Each POST creates a fresh document using server-side content. Publisher labels are display metadata in the catalog. To create one editable copy with PowerShell, run `Invoke-RestMethod -Method Post http://127.0.0.1:4178/api/claims/examples/sample`.

Use the returned claim `_id` for `:id` and a source's embedded `_id` for `:sid`. Claims also contain `title`, `conclusion`, `sources`, `createdAt`, `updatedAt` and the Mongoose version key `__v`.

## Rules

- Strings are trimmed. Required claim titles allow 180 characters. PATCH accepts exactly one string field. Conclusions allow 1,000 characters and require evidence when nonempty. Send an empty conclusion to reopen a review.
- Sources require a title up to 140 characters, a kind of `Supports`, `Challenges` or `Context`, and an HTTP(S) URL without credentials. Notes are optional up to 600 characters. Adding, editing or removing evidence archives the current conclusion and reopens review.
- The server parses each URL, removes its fragment and compares the resulting URL within the claim. The stored URL allows 1,500 characters. Query parameters remain significant.

Errors carry a message, for example `{"message":"Source already added."}`. Expect 400 for invalid input or malformed claim IDs, 404 for missing records or routes, 409 for duplicates or concurrent save conflicts, 413 for oversized JSON and 500 for unexpected failures.


## Argument and citation operations

| Method | Relative path | Request | Success |
| --- | --- | --- | --- |
| PUT | /:id/sources/:sid | Same fields as a new source | 200, citation ID preserved |
| POST | /:id/points | JSON object with a points array of 1–12 items | 201, updated claim |
| PUT | /:id/points/:pid | One complete point | 200, updated claim |
| DELETE | /:id/points/:pid | None | 200, updated claim |

A minimal batch looks like this.

```json
{"points":[{"kind":"Support","text":"The shaded blocks were cooler.","parentId":null,"sourceIds":[],"excerpt":"Temperatures fell in the shade."}]}
```

A point takes 1–500 characters of text and an optional passage of up to 1,000 characters. Valid kinds are Support, Counterclaim, Rebuttal and Fallacy. Only existing points in this claim can be parents. A Rebuttal must answer a Counterclaim directly. Source IDs must be unique and belong to the same claim. A bad item rejects the batch with 400. Use the returned point IDs in a subsequent request for replies. Trying to create a cycle or delete a parent with replies returns 409. Unlinking a source detaches it without erasing passages.

The response includes points and history arrays. Each history entry stores the previous conclusion, its title, change reason and archival timestamp. Veridex keeps the latest 20 in newest-first order. Replacing a conclusion or changing the investigation archives any active review. Using a prior conclusion as a draft writes nothing until the user saves.

## Research routes

| Method | Full path | Body | Result |
| --- | --- | --- | --- |
| POST | /api/claims/research | JSON with query, 2–180 characters | Results and provider warnings. All providers down yields 503. |
| POST | /api/claims/rank | JSON with statement and passages | Relevance in input order. Up to 200 sentences and 32,000 characters total. |
| POST | /api/claims/analyze | JSON with statement and passages | Model, stance, score, label and relevance. Up to 20 passages. |
| POST | /api/documents/word | Raw application/msword bytes up to 10 MiB | JSON with text. Unsupported documents return 400 or 422. |

Model requests accept a statement up to 180 characters and passages up to 1,000 characters each. Busy inference returns 429. Model setup failure returns 503. The endpoints do not persist research. See [interpretation and privacy](RESEARCH.md).

## Local API guard

Only localhost and 127.0.0.1 hosts are allowed. Requests with an Origin header must match the local HTTP origin. A violation returns 403. Malformed JSON returns 400 and bodies over the route limit return 413. These checks do not authenticate users.
