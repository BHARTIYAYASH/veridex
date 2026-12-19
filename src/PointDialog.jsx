import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { outline, pointKinds } from "../shared/argument";

export default function PointDialog({
  claim,
  mode,
  source: target,
  busy,
  error,
  submit,
  open,
}) {
  const ref = useRef(null);
  const edit = mode === "Edit point" ? target : null;
  const remove = mode === "Delete point";
  const reply = mode === "Reply";
  const rows = outline(claim.points);
  const own = edit && rows.find((row) => row.point._id === edit._id);
  const parents = rows.filter(
    (row) =>
      !own ||
      (row.number !== own.number && !row.number.startsWith(own.number + ".")),
  );
  const [parentId, setParent] = useState(
    reply ? target._id : edit?.parentId || "",
  );
  const parent = parents.find((row) => row.point._id === parentId)?.point;
  const initial =
    edit?.kind ||
    (parent?.kind === "Counterclaim"
      ? "Rebuttal"
      : reply
        ? "Counterclaim"
        : "Support");
  const [kind, change] = useState(initial);
  const close = () => {
    if (!busy) open(null);
  };
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("textarea")?.focus();
    return () => dialog.close();
  }, []);
  function save(e) {
    e.preventDefault();
    if (remove) return submit();
    const data = new FormData(e.currentTarget);
    submit({
      text: data.get("text"),
      kind,
      parentId: parentId || null,
      excerpt: data.get("excerpt"),
      sourceIds: data.getAll("sourceIds"),
    });
  }
  return (
    <dialog
      className="editor point-form"
      aria-labelledby="point-title"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <form onSubmit={save}>
        <div className="editor-head">
          <h2 id="point-title">{mode}</h2>
          <button
            type="button"
            aria-label="Close"
            className="icon"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {remove ? (
          <p>
            Delete “{target.text}”? The linked sources will stay in your
            library.
          </p>
        ) : (
          <>
            <label>
              Responds to
              <select
                value={parentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setParent(id);
                  if (
                    kind === "Rebuttal" &&
                    parents.find((row) => row.point._id === id)?.point.kind !==
                      "Counterclaim"
                  )
                    change("Support");
                }}
              >
                <option value="">Main thesis</option>
                {parents.map(({ point, number }) => (
                  <option value={point._id} key={point._id}>
                    {number} · {point.text.slice(0, 82)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Point type
              <select
                name="kind"
                value={kind}
                onChange={(e) => change(e.target.value)}
              >
                {pointKinds.map((k) => (
                  <option
                    key={k}
                    value={k}
                    disabled={
                      k === "Rebuttal" && parent?.kind !== "Counterclaim"
                    }
                  >
                    {k === "Fallacy" ? "Possible fallacy" : k}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Point
              <textarea
                name="text"
                rows={3}
                maxLength={500}
                required
                defaultValue={edit?.text}
                placeholder={
                  kind === "Fallacy"
                    ? "Which reasoning step might be misleading, and why?"
                    : "State one reason, objection or response."
                }
              />
            </label>
            {!!claim.sources.length && (
              <fieldset>
                <legend>Link evidence</legend>
                {claim.sources.map((s) => (
                  <label key={s._id}>
                    <input
                      type="checkbox"
                      name="sourceIds"
                      value={s._id}
                      defaultChecked={edit?.sourceIds.includes(s._id)}
                    />
                    {s.title}
                  </label>
                ))}
              </fieldset>
            )}
            <label>
              Original passage (optional)
              <textarea
                name="excerpt"
                rows={2}
                maxLength={1000}
                defaultValue={edit?.excerpt}
              />
            </label>
          </>
        )}
        {claim.conclusion && (
          <p>Changing the map moves the current conclusion into History.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="editor-foot">
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className={remove ? "danger" : "primary"} disabled={busy}>
            {remove ? "Delete point" : "Save point"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
