# Security review

## Intended use

Run on a trusted personal computer. Express binds to 127.0.0.1. Anyone with local access to the port or database can read and change every investigation. Do not publish this server to the internet, forward its ports, store sensitive research or use a shared database. A public source repository is a separate decision from hosting a service.

## Checks and evidence

- The initial npm audit reported three critical findings in the MongoDB dependency chain. Updated Mongoose to 9.13.6 and mongodb-memory-server-core to 12.1.0. The updated npm audit reported zero known vulnerabilities. Recheck with npm ci, npm ls mongodb and npm audit. This does not assess the downloaded MongoDB executable.
- Git ignore checks covered .env, .cache and .data. A targeted source scan found no matching private key markers, credential-bearing MongoDB URLs, AWS access key identifiers, eval calls or React raw HTML rendering. This limited scan cannot rule out every secret. Inspect staged files and history before publishing.
- Run npm test. The local browser boundary test checks unexpected Host and Origin values, response headers, malformed JSON, oversized payloads and object input where a string is expected. Confirm rejected writes leave the database unchanged. The API returns 403 for disallowed hosts and origins. The default JSON limit is 16 KiB. Batch point creation and model routes permit 128 KiB. The legacy Word endpoint accepts up to 10 MiB of binary input. Larger requests return 413. Excerpts persist even after a link is removed. Avoid confidential documents.
- React renders user text as text. External links require HTTP or HTTPS and cannot contain credentials. The browser opens links separately without a referrer. The backend never fetches source URLs. A valid link can still lead to unsafe or misleading content.
- The server limits script loading to its own origin and denies framing. Inline styles are allowed. Verify with curl.exe -i http://127.0.0.1:4178/api/claims. Check the Content-Security-Policy, Cache-Control, Referrer-Policy and X-Content-Type-Options headers.
- Mongoose receives explicit fields and validated IDs. Optimistic concurrency handles conflicting saves. It cannot protect a stale browser that submits an update after a new server read. Back up data before destructive changes.

## Research privacy

The browser sends submitted queries to Express for public searches. The local server contacts Wikipedia, Crossref and Europe PMC. Search terms may be logged by those providers. Do not submit confidential text. Local models download pinned weights from Hugging Face. Opening a result contacts the publication directly. Process only trusted documents. Extracted passages, if saved, remain in MongoDB until removed. See [limits](RESEARCH.md).

## Remaining risks

No user identity, per-record permissions, rate limits, encryption at rest managed by the app, automatic backups or audit trail. Origin checks protect browsers only. Local tools can omit or forge headers. The full collection is loaded at once. A single document can grow with added sources. Pin and maintain dependencies and the database separately. Review operating system permissions for local files. Before multi-user deployment, add authorization to every query, HTTPS, stricter resource limits, secret management and tested recovery. No external penetration test or independent security certification has been performed.
