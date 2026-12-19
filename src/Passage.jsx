import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { extract, selectedPoints, selectionLimit } from "./extract";
import "./editor.css";
import { readDocument } from "./documents";
import { api } from "./model";
import "./passage.css";

export default function Passage({ claim, close, create, error, busy }) {
  const dialog = useRef(null);
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [rows, setRows] = useState(null);
  const [issue, setIssue] = useState("");
  const [reading, setReading] = useState(false);
  const [sections, setSections] = useState([]);
  const [section, setSection] = useState(0);
  const points = selectedPoints(rows ?? [], source);
  const invalid = points.some((p) => !p.text || p.text.length > 500);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    el.querySelector("textarea").focus();
    return () => el.close();
  }, []);

  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setReading(true);
    setIssue("");
    try {
      const parts = await readDocument(file);
      setSections(parts);
      setSection(0);
      setText(parts[0]);
    } catch (err) {
      setIssue(
        err instanceof TypeError
          ? "Could not read this file. Check the file type or save as UTF-8 text."
          : err.message,
      );
    } finally {
      setReading(false);
    }
  }
  async function rank() {
    setReading(true);
    setIssue("");
    try {
      const { relevance } = await api("/rank", "POST", {
        statement: claim.title,
        passages: rows.map((r) => r.excerpt),
      });
      const order = relevance
        .map((_, index) => index)
        .sort((a, b) => relevance[b] - relevance[a]);
      setRows(rows.map((r, i) => ({ ...r, rank: order.indexOf(i) + 1 })));
      dialog.current.querySelector(".passage-list").scrollTop = 0;
    } catch (err) {
      setIssue(err.message);
    } finally {
      setReading(false);
    }
  }
  async function classify() {
    setReading(true);
    setIssue("");
    try {
      const { results } = await api("/analyze", "POST", {
        statement: claim.title,
        passages: points.map((p) => p.excerpt),
      });
      let i = 0;
      setRows(
        rows.map((row) => {
          if (!row.selected) return row;
          const result = results[i++];
          return {
            ...row,
            kind:
              result.stance === "Supports"
                ? "Support"
                : result.stance === "Challenges"
                  ? "Counterclaim"
                  : row.kind,
            reason:
              "Local AI · " +
              result.stance +
              " relative to the thesis. " +
              (result.stance === "Unclear" ? "Role unchanged. " : "") +
              "Check the wording before saving.",
          };
        }),
      );
    } catch (err) {
      setIssue(err.message);
    } finally {
      setReading(false);
    }
  }

  function update(index, patch) {
    setRows((old) =>
      old.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function submit(event) {
    event.preventDefault();
    if (busy || reading) return;
    if (rows) {
      if (!invalid && points.length && points.length <= selectionLimit)
        create(points);
      return;
    }
    try {
      setIssue("");
      setRows(extract(text));
    } catch (err) {
      setIssue(err.message);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="editor passage"
      aria-labelledby="passage-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="editor-head">
          <h2 id="passage-heading">Extract points</h2>
          <button
            type="button"
            className="icon"
            aria-label="Close"
            onClick={close}
            disabled={busy}
          >
            <X />
          </button>
        </div>
        <label>
          Link to source
          <select
            aria-label="Link to source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            disabled={busy}
          >
            <option value="">No source</option>
            {claim.sources.map((s) => (
              <option key={s._id} value={s._id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        {!rows ? (
          <>
            {sections.length > 1 && (
              <label>
                Section · switching replaces the text below
                <select
                  value={section}
                  onChange={(e) => {
                    const index = Number(e.target.value);
                    setSection(index);
                    setText(sections[index]);
                    setIssue("");
                  }}
                >
                  {sections.map((part, i) => (
                    <option key={i} value={i}>
                      {i + 1} of {sections.length} · {part.slice(0, 40)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Passage
              <textarea
                aria-label="Passage"
                value={text}
                disabled={reading}
                rows={6}
                placeholder="Paste a passage or choose a file below."
                onChange={(e) => {
                  setText(e.target.value);
                  setIssue("");
                }}
              />
            </label>
            <p>
              {text.length.toLocaleString()} / 32,000 characters. Only selected
              sentences and your edits will be saved.
            </p>
            {!text && (
              <label>
                Import PDF, Word, TXT or Markdown · up to 10 MB
                <input
                  type="file"
                  aria-label="Import document"
                  accept=".txt,.md,.docx,.doc,.pdf"
                  disabled={reading}
                  onChange={importFile}
                />
              </label>
            )}
          </>
        ) : (
          <>
            <p>
              Choose up to {selectionLimit} sentences. Local keyword rules
              suggest a role for each point. Check the reasoning and revise as
              needed.
            </p>
            <div className="ai-options">
              <button
                type="button"
                className="secondary"
                disabled={busy || reading}
                onClick={rank}
              >
                Rank by relevance
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy || reading || !points.length}
                onClick={classify}
              >
                {reading
                  ? "Analyzing locally…"
                  : "Analyze selected with local AI"}
              </button>
            </div>
            <p>
              Ranking finds related sentences. Analysis suggests support or
              contradiction for selected text. First use downloads local models.
            </p>
            <div className="passage-list" inert={reading ? true : undefined}>
              {rows
                .map((row, i) => ({ row, i }))
                .sort((a, b) => (a.row.rank ?? a.i) - (b.row.rank ?? b.i))
                .map(({ row, i }) => (
                  <div className="passage-row" key={i}>
                    <label className="passage-choice">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        aria-label={`Select sentence ${i + 1}`}
                        disabled={
                          busy ||
                          (!row.selected && points.length >= selectionLimit)
                        }
                        onChange={(e) =>
                          update(i, { selected: e.target.checked })
                        }
                      />
                      <span>
                        {row.rank && <b>#{row.rank} · </b>}
                        {row.excerpt}
                      </span>
                    </label>
                    <p>{row.reason}</p>
                    {row.selected && (
                      <>
                        <label>
                          Kind {i + 1}
                          <select
                            aria-label={`Kind ${i + 1}`}
                            value={row.kind}
                            disabled={busy}
                            onChange={(e) =>
                              update(i, { kind: e.target.value })
                            }
                          >
                            {["Support", "Counterclaim", "Fallacy"].map((k) => (
                              <option key={k}>{k}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Point {i + 1}
                          <textarea
                            rows={2}
                            aria-label={`Point ${i + 1}`}
                            value={row.text}
                            disabled={busy}
                            onChange={(e) =>
                              update(i, { text: e.target.value })
                            }
                          />
                        </label>
                        {(!row.text.trim() || row.text.trim().length > 500) && (
                          <p role="alert">
                            Write a point of 1 to 500 characters. The full
                            excerpt stays attached.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ))}
            </div>
          </>
        )}
        {reading && !rows && <p role="status">Reading document locally…</p>}
        {(issue || error) && <p role="alert">{issue || error}</p>}
        <div className="editor-foot">
          {rows && <span aria-live="polite">{points.length} selected</span>}
          {rows && (
            <button
              type="button"
              className="secondary"
              disabled={busy || reading}
              onClick={() => {
                if (
                  !rows.some((r) => r.selected || r.text !== r.excerpt) ||
                  window.confirm(
                    "Discard your selections and edits to revise the passage?",
                  )
                )
                  setRows(null);
              }}
            >
              Back
            </button>
          )}
          <button
            type="submit"
            className="primary"
            disabled={
              busy || reading || !!(rows && (invalid || !points.length))
            }
          >
            {rows ? "Add points" : "Review sentences"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
