# Code0 development record

Open the Veridex repository root in VS Code. Install [Code0 by Frigga](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Run `npm test` and `npm run build` for a baseline. Use the prompts one at a time in the extension. Review each diff and run the checks yourself. Never paste credentials or local research data.

These are planned activities. No Code0 use is claimed yet. Complete three to five actual activities. Replace the pending paragraph in README.md with a short summary of the completed tasks, assistance, independent checks and outcomes. Keep the detailed record below and remove unused plans before submission.

## 1. Understand the review workflow

> In this Veridex MERN workspace, inspect src/main.jsx and server/app.js. Trace creating a claim, adding evidence, saving a conclusion and deleting evidence from React through Express to MongoDB. Identify where status is derived and where conclusions are cleared. Give file and function references and one possible edge case. Do not edit files.

Verify by tracing the code yourself. Use browser Network tools to compare the PATCH and DELETE responses with the screen after refresh. Explain the status changes in your own words.

## 2. Improve review validation

> In server/app.js inspect PATCH /api/claims/:id. Verify the existing guard rejects an empty object, unsupported fields, null values and simultaneous title and conclusion changes with a clear HTTP 400 JSON message. Preserve the ability to reopen a review with an empty string conclusion. Add Supertest regression cases in tests/api.test.js that verify invalid requests leave stored data unchanged. Keep existing routes and dependencies.

Run the new tests. If a defect appears, reproduce it before fixing it. Inspect a GET after a rejected update and check that the existing conclusion survives. Run npm test.

## 3. Improve evidence comparison

> In src/main.jsx and src/style.css, add accessible per-category counts to the evidence map for Supports, Challenges and Context, including zero counts. Derive counts from the selected claim’s existing sources. Avoid new requests, dependencies or stored counters. Keep the narrow mobile layout readable. Explain the changes.

Run npm run build and reload the running app, or run npm run dev if stopped. Add two supporting sources and one challenge. Verify counts of 2, 1 and 0. Remove a source, switch claims, refresh and check at a narrow viewport.

## 4. Test database duplicate handling

> Read server/app.js and tests/api.test.js. Add missing integration coverage for per-claim duplicate URL detection using the existing isolated MongoDB setup. Test mixed-case hostnames, default HTTPS port and fragments, then confirm the same URL is allowed on another claim. Verify stored counts via GET after conflict. Explain each assertion. Avoid redundant tests and do not change production behavior.

Run npm test and inspect actual response codes and counts. Manually repeat with https://EXAMPLE.org:443/report#one and https://example.org/report#two. Explain why hostname and fragment handling differ from path handling.

## Actual activity log

Fill each row only after performing the activity. Record failed checks and fixes honestly. Include a commit or test output reference where useful.

| Date and task | How Code0 helped | What I accepted or changed | My independent checks and observed results | Final outcome and evidence |
| --- | --- | --- | --- | --- |
| | | | | |
| | | | | |
| | | | | |
| | | | | |
