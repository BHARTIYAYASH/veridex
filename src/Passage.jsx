import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  extract,
  passageLimit,
  selectedPoints,
  selectionLimit,
} from "./extract";
import "./editor.css";
import "./passage.css";

export default function Passage({ claim, close, create, error, busy }) {
  const dialog = useRef(null);
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [rows, setRows] = useState(null);
  const [issue, setIssue] = useState("");
  const [reading, setReading] = useState(false);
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
      if (!/\.(txt|md)$/i.test(file.name) || file.size > passageLimit * 4)
        throw new Error("Choose a .txt or .md file under 128 KB.");
      const value = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (value.length > passageLimit || value.includes("\u0000"))
        throw new Error("Use plain text up to 32,000 characters.");
      setText(value);
    } catch (err) {
      setIssue(
        err instanceof TypeError
          ? "Save the file as UTF-8 and try again."
          : err.message,
      );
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
                Import UTF-8 text or Markdown
                <input
                  type="file"
                  accept=".txt,.md"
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
            <div className="passage-list">
              {rows.map((row, i) => (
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
                    <span>{row.excerpt}</span>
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
                          onChange={(e) => update(i, { kind: e.target.value })}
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
                          onChange={(e) => update(i, { text: e.target.value })}
                        />
                      </label>
                      {(!row.text.trim() || row.text.trim().length > 500) && (
                        <p role="alert">
                          Write a point of 1 to 500 characters. The full excerpt
                          stays attached.
                        </p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        {(issue || error) && <p role="alert">{issue || error}</p>}
        <div className="editor-foot">
          {rows && <span aria-live="polite">{points.length} selected</span>}
          {rows && (
            <button
              type="button"
              className="secondary"
              disabled={busy}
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
