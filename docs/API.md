# Veridex HTTP API

Use `http://127.0.0.1:4178/api/claims` as the base URL. Send JSON with `Content-Type: application/json` and a maximum body size of 16 KiB. The workspace is local and has no authentication.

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
- Sources require a title up to 140 characters, a kind of `Supports`, `Challenges` or `Context`, and an HTTP(S) URL without credentials. Notes are optional up to 600 characters. Adding or removing evidence clears the conclusion.
- The server parses each URL, removes its fragment and compares the resulting URL within the claim. The stored URL allows 1,500 characters. Query parameters remain significant.

Errors carry a message, for example `{"message":"Source already added."}`. Expect 400 for invalid input or malformed claim IDs, 404 for missing records or routes, 409 for duplicates or concurrent save conflicts, 413 for oversized JSON and 500 for unexpected failures.


## Local API guard

Only localhost and 127.0.0.1 hosts are allowed. Requests with an Origin header must match the local HTTP origin. A violation returns 403. Malformed JSON returns 400 and bodies above 16 KiB return 413. These checks do not authenticate users.
