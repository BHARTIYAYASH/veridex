# Two-minute walkthrough

Use the [Windows runbook](RUNBOOK.md) to launch Veridex. Start in **Example library**. Inspect the urban trees claim in the list and map. Open a source, then select **Save a copy** and **Export report**. The library stays unchanged. For a second demonstration, use the fictional data below.

1. Create **Hybrid work improves team productivity**. Show the draft and explain why review requires a source.
2. Add **Delivery report** using `https://example.org/report`. Select **Supports** and note that the pilot team delivered more projects. Show the change to **In review**.
3. Try adding the same URL with `#results` appended. Show the duplicate warning. Change the URL to `https://example.org/interviews`, the title to **Team interviews**, and the relationship to **Challenges**. Note longer waits for decisions.
4. Open **Map view**. Explain why conflicting evidence matters. Select **Review claim** and save “Delivery improved during the pilot, but coordination slowed.” Refresh and filter for reviewed claims.
5. Reset the filter to **All claims**. Add a **Context** source at `https://example.org/method` titled **Survey method**. Show that the conclusion clears and the investigation reopens.

![Example evidence map](map.png)

## Interview FAQ

**Why embed sources in a claim?** The workspace reads them together. A single MongoDB document update can change the evidence and clear the conclusion together. Large investigations would need a different storage strategy.

**How do duplicates work?** The API parses HTTP and HTTPS URLs, strips fragments and compares normalized URLs within one claim. Different query strings can still identify equivalent pages.

**Does the app establish truth?** A person evaluates the sources and writes a conclusion. The map groups evidence by its role without assigning a truth score.

**What would change for a public deployment?** Add authentication, enforce ownership on every query, and paginate results. This version is a single-user local workspace.

**How did you verify it?** Run the tests yourself. Explain one API assertion and repeat the duplicate-source check manually. Describe only Code0 tasks you personally performed and verified.
