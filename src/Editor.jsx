import { gaps } from "../shared/argument";
import React, { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import "./editor.css";

export default function Editor({
  mode,
  source,
  claim,
  busy,
  submit,
  error,
  isExample,
  open,
}) {
  const ref = useRef(null);
  const close = () => open(null);
  const details = mode === "Source details";
  const about = mode === "About this example";
  const destructive = mode === "Delete claim" || mode === "Remove source";
  const evidence = ["Add evidence", "Edit source", "Save source"].includes(
    mode,
  );
  const edit = mode === "Edit claim";

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("input, textarea")?.focus();
    return () => dialog.close();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    if (!busy && !details && !about)
      submit(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <dialog
      ref={ref}
      className="editor"
      aria-labelledby="editor-heading"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={handleSubmit}>
        <div className="editor-head">
          <h2 id="editor-heading">{mode}</h2>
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
        {details ? (
          <>
            <small>{source.kind}</small>
            <h3>{source.title}</h3>
            {source.note && <p>{source.note}</p>}
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.publisher || new URL(source.url).hostname}{" "}
              <ArrowUpRight size={16} />
            </a>
            {claim.points?.some((p) => p.sourceIds.includes(source._id)) && (
              <div>
                <h3>Cited by</h3>
                {claim.points
                  .filter((p) => p.sourceIds.includes(source._id))
                  .map((p) => (
                    <p key={p._id}>{p.text}</p>
                  ))}
              </div>
            )}
          </>
        ) : about ? (
          <>
            <p>
              This example shows how different sources can support, challenge or
              add context to a claim. Open a source to read the underlying
              research.
            </p>
            <p>
              Choose “Save a copy” to edit this investigation in your workspace.
              The original example stays unchanged.
            </p>
          </>
        ) : destructive ? (
          <>
            <h3>{source?.title ?? claim.title}</h3>
            <p>
              {source
                ? "Removing this source unlinks it from every point. The points and original passages will remain."
                : "This permanently deletes the claim, all its evidence and any conclusion."}
            </p>
          </>
        ) : mode === "Review claim" ? (
          <>
            <label>
              Conclusion
              <textarea
                name="conclusion"
                defaultValue={source?.conclusion ?? claim.conclusion}
                rows={6}
                maxLength={1000}
                required={!claim.conclusion}
                placeholder="What does the evidence establish?"
              />
            </label>
            {source && (
              <p>
                Draft from {new Date(source.at).toLocaleString()}. Check it
                against the current evidence before saving.
              </p>
            )}
            {gaps(claim.points)
              .filter((g) => g.rows.length)
              .map((g) => (
                <p key={g.label}>
                  {g.label} · {g.rows.length}
                </p>
              ))}
            {claim.conclusion && (
              <p>Clear your conclusion and save to reopen this review.</p>
            )}
          </>
        ) : (
          <>
            <label>
              {evidence ? "Source title" : "Claim"}
              <input
                name="title"
                required
                maxLength={evidence ? 140 : 180}
                defaultValue={edit ? claim.title : (source?.title ?? "")}
                placeholder={
                  evidence
                    ? "Article or report title"
                    : "What statement are you investigating?"
                }
              />
            </label>
            {evidence && (
              <>
                <label>
                  Source URL
                  <input
                    type="url"
                    name="url"
                    defaultValue={source?.url}
                    required
                    maxLength={1500}
                    placeholder="https://"
                  />
                </label>
                <label>
                  Relationship
                  <select name="kind" defaultValue={source?.kind}>
                    <option>Supports</option>
                    <option>Challenges</option>
                    <option>Context</option>
                  </select>
                </label>
                <label>
                  Notes (optional)
                  <textarea
                    name="note"
                    defaultValue={source?.note}
                    maxLength={600}
                    rows={3}
                    placeholder="How does this source relate to the claim?"
                  />
                </label>
              </>
            )}
          </>
        )}
        {claim?.conclusion &&
          (edit || evidence || mode === "Remove source") && (
            <p>
              This change will move the conclusion into History and reopen the
              review.
            </p>
          )}
        {error && <p role="alert">{error}</p>}
        <div className="editor-foot">
          {details && !isExample && (
            <button
              type="button"
              className="secondary"
              onClick={() => open("Edit source", source)}
            >
              Edit source
            </button>
          )}
          {details && !isExample && (
            <button
              type="button"
              className="danger"
              onClick={() => open("Remove source", source)}
            >
              Remove source
            </button>
          )}
          <button
            type="button"
            className="secondary"
            onClick={close}
            disabled={busy}
          >
            {details || about ? "Done" : "Cancel"}
          </button>
          {!details && !about && (
            <button
              type="submit"
              className={destructive ? "danger" : "primary"}
              disabled={busy}
            >
              {destructive ? mode : "Save"}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
