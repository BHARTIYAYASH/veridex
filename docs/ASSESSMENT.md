# Frigga Cloud engineering checklist

## Who this helps

A student preparing a debate, a journalist checking a headline and an analyst testing a recommendation all have the same problem. A citation may support only part of an argument. A later correction can change the conclusion. Veridex keeps the reasoning, the cited passages and prior conclusions together so the next reader can challenge a specific step.

## Demonstrate the workflow

Open the urban trees example. Save a copy. Under Argument map, follow the surface-temperature claim to its objection and the separate air-temperature study. Answer the open nighttime objection, then export the report. Record a conclusion, correct a source and inspect History. Explain which claim changed and why a saved review needs another look.

## Implementation evidence

| Requirement | Where to inspect | How to check |
| --- | --- | --- |
| Practical problem | [Walkthrough](../README.md) | Identify the difference between surface heat and air temperature using the linked sources. |
| Core features and user flow | [Demo](DEMO.md) | Create a claim, link evidence, map replies, review and revise. |
| Functional React interface | [Workspace](../src/main.jsx), [argument tree](../src/Reasoning.jsx) | Switch between evidence, argument map and history. |
| Node and Express APIs | [Routes](../server/app.js), [point routes](../server/points.js) | Compare requests and returned documents with the [API contract](API.md). |
| MongoDB integration | [Connection](../server/db.js), [schemas](../server/claim.js) | Reload a saved copy and inspect references. Tests use a separate temporary database. |
| Input validation | [Validation](../server/validation.js), point routes | Try a duplicate URL, missing evidence, invalid parent or invalid batch. Verify previous state remains intact. |
| Usability | [Desktop](arguments.png), [mobile](arguments-mobile.png) | Open a citation from a cue card. Escape closes the source, then a second press leaves focus mode. |
| Maintainable architecture | [Design decisions](ARCHITECTURE.md), [source guide](FILES.md) | Trace a claim from a React dialog to a single MongoDB write. |
| Readability and conventions | [Shared outline](../shared/argument.js), [parser](../src/extract.js) | Follow the same point numbers through the argument tree, radar and exported report. |
| API and database handling | [Client](../src/model.js), [server](../server/app.js) | Check empty success responses, structured errors and failed saves. |
| Major workflow tests | [Browser script](../smoke.mjs) | Run npm run build and node smoke.mjs. |
| Bug fixes | [Test guide](TESTING.md) | Repeat the source correction and review recovery cases. |
| API and database verification | [Integration tests](../tests/api.test.js) | Run npm test. Confirm all-or-nothing saves, link integrity and history retention. |
| Limitations | [Security](SECURITY.md), [README](../README.md) | Explain localhost scope, review history bounds and sentence suggestion errors. |

## Development and verification

The [development examples](../README.md#ai-development-experience) connect five implementation decisions to their tests. The [research guide](RESEARCH.md) explains how ranking differs from agreement. The [reproduction guide](SUBMISSION.md) covers the build and local demonstration.
