# Veridex project planner

Start in [README](../README.md). Follow this sequence when inheriting the project.

| Step | Files to open | Completion check |
|---|---|---|
| 1. Understand the problem | [Demo](DEMO.md) | Explain why a count cannot determine truth |
| 2. Start locally | [Runbook](RUNBOOK.md), package.json, .env.example | Open the app at 127.0.0.1 and see the claim list |
| 3. Trace one request | [Architecture](ARCHITECTURE.md), [File map](FILES.md) | Point to the submit handler, router, schema and re-render |
| 4. Exercise the contract | [API](API.md) | Create, review and remove a fictional claim |
| 5. Verify changes | [Tests](TESTING.md), [Security](SECURITY.md) | Build, run API tests and browser workflow, inspect audit |
| 6. Review development decisions | [AI development experience](../README.md#ai-development-experience) | Connect each change to the behavior its test protects |
| 7. Reproduce the demo | [Reproduction guide](SUBMISSION.md) | Start from a clean clone and trace a citation through a review |

## Scope decisions

The first release solves one problem for one researcher. A claim has a title, evidence and a human conclusion. There is no automatic truth score. Status follows saved data. Changes archive the current conclusion. Export important reports separately before deleting an investigation.

Keep the first release local. History keeps the latest 20 prior conclusions. Full document snapshots would be a separate feature. For shared use, design accounts and per-record access checks before hosting. For large collections, move search and paging to the API before adding more dashboard statistics. Each change needs its own test for unauthorized access, history retention or page consistency as appropriate.

