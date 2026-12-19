import React, { useState } from "react";
import {
  Search,
  ArrowUpRight,
  Plus,
  ScanText,
  ClipboardCheck,
} from "lucide-react";
import { api, domain } from "./model";
import { material, summarize, findings } from "./review";
import "./research.css";

export default function Research({ claim, isExample, open, copy, active }) {
  const [query, setQuery] = useState(claim.title);
  const [statement, setStatement] = useState(claim.title);
  const [web, setWeb] = useState(null);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [analysis, setReport] = useState(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("Saved");
  if (!active) return null;
  const report =
    origin === "Web" || analysis?.version === claim.updatedAt ? analysis : null;

  const items = origin === "Saved" ? material(claim) : web?.results || [];
  const passages = items.filter((s) => s.note?.trim()).slice(0, 20);
  const visible = report
    ? [...report.checked, ...items.filter((item) => !passages.includes(item))]
    : items;
  const has = (s) => claim.sources.some((row) => row.url === s.url);
  function reset() {
    setReport(null);
    setError("");
    setCopied(false);
  }
  async function search(e) {
    e.preventDefault();
    reset();
    setWorking("search");
    try {
      const result = await api("/research", "POST", { query });
      setWeb({ ...result, query });
      setOrigin("Web");
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking("");
    }
  }
  async function check() {
    reset();
    setWorking("check");
    try {
      const { results } = await api("/analyze", "POST", {
        statement,
        passages: passages.map((s) => s.note),
      });
      const checked = passages.map((s, i) => ({ ...s, analysis: results[i] }));
      setReport({
        version: claim.updatedAt,
        checked: checked.sort(
          (a, b) => b.analysis.relevance - a.analysis.relevance,
        ),
        ...summarize(checked),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking("");
    }
  }
  async function copyFindings() {
    try {
      await navigator.clipboard.writeText(findings(statement, report.checked));
      setCopied(true);
    } catch {
      setError("Clipboard unavailable. Select the passages to copy manually.");
    }
  }
  return (
    <div className="lab">
      <form onSubmit={search}>
        <h2>Web research</h2>
        <div className="query">
          <input
            aria-label="Research query"
            type="search"
            value={query}
            required
            minLength={2}
            maxLength={180}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="primary" disabled={!!working}>
            <Search />
            {working === "search" ? "Searching…" : "Find sources"}
          </button>
        </div>
        <p>
          Only the search you submit goes to Wikipedia, Crossref and Europe PMC.
          Leave out private details.
        </p>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="lab-grid">
        <section className="checker">
          <h3>
            <ScanText />
            Fact check
          </h3>
          <label>
            Statement to test
            <textarea
              rows={3}
              maxLength={180}
              disabled={!!working}
              value={statement}
              onChange={(e) => {
                reset();
                setStatement(e.target.value);
              }}
            />
          </label>
          <p>
            Use a statement, not a question. Local AI compares it with{" "}
            {passages.length}{" "}
            {origin === "Saved" ? "saved notes or excerpts" : "search snippets"}
            . It cannot verify the full articles or establish truth.
          </p>
          {items.length > passages.length && (
            <p>
              Excluded {items.length - passages.length} entries. Up to 20
              passages with text can be checked.
            </p>
          )}
          <button
            className="primary"
            disabled={
              !!working ||
              !passages.length ||
              !statement.trim() ||
              statement.trim().endsWith("?")
            }
            onClick={check}
          >
            {working === "check" ? "Analyzing locally…" : "Check evidence"}
          </button>
          {report ? (
            <div className="finding" role="status">
              <strong>{report.title}</strong>
              <p>{report.counts}</p>
              <p>
                Counts describe passages. Several may come from one study.
                Verify each match at its source.
              </p>
              <button onClick={copyFindings}>
                <ClipboardCheck />
                {copied ? "Copied" : "Copy findings"}
              </button>
            </div>
          ) : (
            <p>
              First use downloads MiniLM and MobileBERT. Your passages stay on
              this machine.
            </p>
          )}
        </section>
        <section className="hits">
          <div className="tabs">
            {["Saved", "Web"].map((k) => (
              <button
                key={k}
                disabled={!!working}
                aria-pressed={origin === k}
                onClick={() => {
                  reset();
                  setOrigin(k);
                }}
              >
                {k === "Saved" ? "Saved evidence" : "Web results"}
              </button>
            ))}
          </div>
          {origin === "Web" && web && (
            <>
              <p>Results for “{web.query}”</p>
              {web.warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </>
          )}
          {!items.length && (
            <p className="empty">
              {origin === "Saved"
                ? "Link a passage or add a source with notes, or search the web above."
                : web
                  ? "No results. Try fewer keywords."
                  : "Search for publications and background reading above."}
            </p>
          )}
          {report && (
            <p>
              Sorted by semantic relevance. Relevance alone does not imply
              support.
            </p>
          )}
          {visible.map((s, index) => {
            const match = s.analysis;
            return (
              <div className="hit" key={s.url + index}>
                <div>
                  <small>
                    {s.provider} ·{" "}
                    {s.publisher && s.publisher !== s.provider
                      ? s.publisher
                      : domain(s)}
                    {s.kind && " · " + s.kind}
                  </small>
                  {match && (
                    <span
                      className={
                        "badge " +
                        (match.stance === "Unclear" ? "Context" : match.stance)
                      }
                    >
                      AI · {match.stance}
                    </span>
                  )}
                </div>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title} <ArrowUpRight />
                </a>
                <p>
                  {s.note ||
                    "No abstract available. Open the source to read it."}
                </p>
                {origin === "Web" &&
                  (has(s) ? (
                    <small>Already linked</small>
                  ) : isExample ? (
                    <button onClick={copy}>Save a copy to add sources</button>
                  ) : (
                    <button
                      onClick={() =>
                        open("Save source", { ...s, kind: "Context" })
                      }
                    >
                      <Plus />
                      Add to evidence
                    </button>
                  ))}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
