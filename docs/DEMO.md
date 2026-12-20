# Two-minute walkthrough

Use the [Windows runbook](RUNBOOK.md) to launch Veridex. Start in **Example library**. Inspect the urban trees claim in the list and map. Open a source, then select **Save a copy** and **Export report**. The library stays unchanged. For a second demonstration, use the fictional data below.

1. Create **Hybrid work improves team productivity**. Show the draft and explain why review requires a source.
2. Add **Delivery report** using `https://example.org/report`. Select **Supports** and note that the pilot team delivered more projects. Show the change to **In review**.
3. Try adding the same URL with `#results` appended. Show the duplicate warning. Change the URL to `https://example.org/interviews`, the title to **Team interviews**, and the relationship to **Challenges**. Note longer waits for decisions.
4. Open **Map view**. Explain why conflicting evidence matters. Select **Review claim** and save “Delivery improved during the pilot, but coordination slowed.” Refresh and filter for reviewed claims.
5. Reset the filter to **All claims**. Add a **Context** source at `https://example.org/method` titled **Survey method**. Show that the conclusion clears and the investigation reopens.

![Example evidence map](map.png)

## Demonstrate what changed after review

1. Open the urban trees example and save a copy. Open **Argument map**. Choose section 2 under unanswered objections.
2. Reply with a rebuttal and cite a source. Explain why an answer can still be weak even when the open count reaches zero.
3. Select **Extract points**. Paste “The street was cooler. However, the comparison omitted humidity.” Select the second sentence, refine its wording and keep the original text beside it.
4. Save a conclusion, then open a cited source and correct its note. Show how the source stays linked and the earlier decision moves to **History**.
5. Export the report. Walk from an objection to the numbered reference. Explain why the app leaves the final judgment to the reviewer.

## Design questions

**Why embed sources in a claim?** The workspace reads them together. A single MongoDB document update can change the evidence and clear the conclusion together. Large investigations would need a different storage strategy.

**How do duplicates work?** The API parses HTTP and HTTPS URLs, strips fragments and compares normalized URLs within one claim. Different query strings can still identify equivalent pages.

**Does the app establish truth?** A person evaluates the sources and writes a conclusion. The map groups evidence by its role without assigning a truth score.

**What would change for a public deployment?** Add authentication, enforce ownership on every query, and paginate results. This version is a single-user local workspace.

**What happens if a search service fails?** The other providers can still return results. When every provider fails, the API returns HTTP 503 and a message about retrying the search. The [research tests](../tests/research.test.js) simulate both cases.
