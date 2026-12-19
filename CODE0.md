# Code0 development record

## Connect Code0 to Codex

1. Open the repository folder in VS Code. On this development machine the Codex CLI is installed and `codex login status` confirmed a ChatGPT sign-in. This verifies the CLI only.
2. Fully quit and reopen VS Code if Code0 reports that Codex is missing. In a fresh integrated terminal, check `codex --version` and `codex login status`. If the command is missing, check `where.exe codex` and the terminal PATH.
3. Open [Code0 by Frigga](https://marketplace.visualstudio.com/items?itemName=frigga.code0), sign in if prompted, select Veridex and choose **Codex** in the Code0 chat provider menu. Code0 can use the signed-in CLI. Check the selected provider in the chat header. Avoid sharing unrelated repositories.
4. Run `npm test` and `npm run build` for a baseline. Send each prompt in Code0 chat. Read the answer, review changes, and run the checks yourself. Keep credentials and private data out of chat.

These are planned activities. No Code0 use is claimed yet. Complete three to five actual activities. Replace the pending paragraph in README.md with a short summary of the completed tasks, assistance, independent checks and outcomes. Keep the detailed record below and remove unused plans before submission.

## 1. Understand the review workflow

> In this Veridex MERN workspace, inspect src/main.jsx, src/model.js, server/app.js, server/claim.js and server/points.js. Trace creating a claim, adding evidence, saving a conclusion and deleting evidence from React through Express to MongoDB. Identify where status is derived and how the earlier conclusion is archived and citations are detached. Give file and function references and one possible edge case. Do not edit files.

Verify by tracing the code yourself. Use browser Network tools to compare the PATCH and DELETE responses with the screen after refresh. Explain the status changes in your own words.

## 2. Improve review validation

> In server/app.js inspect PATCH /api/claims/:id. Verify the existing guard rejects an empty object, unsupported fields, null values and simultaneous title and conclusion changes with a clear HTTP 400 JSON message. Preserve the ability to reopen a review with an empty string conclusion. Add Supertest regression cases in tests/api.test.js that verify invalid requests leave stored data unchanged. Keep existing routes and dependencies.

Run the new tests. If a defect appears, reproduce it before fixing it. Inspect a GET after a rejected update and check that the existing conclusion survives. Run npm test.

## 3. Check keyboard access to the map

> Trace the path from src/EvidenceMap.jsx through source details in the React workspace. Add a browser regression check for opening an example source with Enter, closing with Escape and returning focus to the original source. Use the existing Playwright setup. If focus is lost, explain why and propose the smallest correction.

Run `npm run build` and `node smoke.mjs`. Repeat manually with only the keyboard. Record whether the focused source is still visible after closing details.

## 4. Verify that saved examples are independent

> Check the existing catalog test in tests/api.test.js and POST /api/claims/examples/:key in server/app.js. Add an isolated integration test that saves the same example twice, removes a source from one copy and verifies the second copy and the original catalog retain all sources. Explain how MongoDB assigns IDs. Avoid changes to production code.

Run `npm test`. In the browser, repeat with two copies of the urban trees example. Look for five sources on the edited copy and six on the untouched copy and original. Delete only your disposable copies.

## Actual activity log

Fill each row only after performing the activity. Record failed checks and fixes honestly. Include a commit or test output reference where useful.

| Date and task | How Code0 helped | What I accepted or changed | My independent checks and observed results | Final outcome and evidence |
| --- | --- | --- | --- | --- |
| | | | | |
| | | | | |
| | | | | |
| | | | | |
