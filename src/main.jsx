import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUpRight,
  Network,
  List,
  X,
  Check,
} from "lucide-react";
import "./style.css";
const kinds = ["Supports", "Challenges", "Context"];
const status = (c) =>
  c.conclusion ? "Reviewed" : c.sources.length ? "In review" : "Draft";
async function api(path = "", method = "GET", data) {
  const r = await fetch("/api/claims" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (r.status === 204) return;
  const body = await r.json();
  if (!r.ok) throw Error(body.message);
  return body;
}
function Editor({ mode, claim, submit, close, error, busy }) {
  const source = mode === "Add evidence",
    review = mode === "Review claim";
  return (
    <div className="shade">
      <form
        role="dialog"
        aria-label={mode}
        onSubmit={(e) => {
          e.preventDefault();
          submit(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <header>
          <h2>{mode}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {review ? (
          <label>
            Conclusion
            <textarea
              autoFocus
              name="conclusion"
              maxLength={1000}
              defaultValue={claim.conclusion}
              placeholder="What does the evidence establish? Clear to reopen."
            />
          </label>
        ) : (
          <label>
            {source ? "Source title" : "Claim"}
            <input
              required
              autoFocus
              name="title"
              maxLength={source ? 140 : 180}
              defaultValue={mode === "Edit claim" ? claim.title : ""}
            />
          </label>
        )}
        {source && (
          <>
            <label>
              Source URL
              <input
                type="url"
                name="url"
                required
                maxLength={1500}
                placeholder="https://…"
              />
            </label>
            <label>
              Relationship
              <select name="kind">
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Notes
              <textarea name="note" maxLength={600} />
            </label>
          </>
        )}
        {claim?.conclusion && !review && mode !== "New claim" && (
          <p>Saving will clear the existing conclusion and reopen review.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          Save
        </button>
      </form>
    </div>
  );
}
function Evidence({ claim: c, remove }) {
  const [map, setMap] = useState(false);
  return (
    <>
      <header>
        <h2>Evidence ({c.sources.length})</h2>
        <button onClick={() => setMap(!map)}>
          {map ? (
            <>
              <List />
              List view
            </>
          ) : (
            <>
              <Network />
              Map view
            </>
          )}
        </button>
      </header>
      {!c.sources.length ? (
        <p>Add a source to begin reviewing this claim.</p>
      ) : (
        <div className={map ? "map" : ""}>
          {map && <strong>{c.title}</strong>}
          {(map ? kinds : ["All"]).map((k) => (
            <section key={k}>
              {map && <b className={k}>{k}</b>}
              {c.sources
                .filter((s) => !map || s.kind === k)
                .map((s) => (
                  <article key={s._id}>
                    <header>
                      <small className={s.kind}>{s.kind}</small>
                      <button
                        aria-label={"Remove " + s.title}
                        onClick={() => remove(s)}
                      >
                        <Trash2 />
                      </button>
                    </header>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.title} <ArrowUpRight />
                    </a>
                    <p>{s.note || new URL(s.url).hostname}</p>
                  </article>
                ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
function App() {
  const [items, set] = useState([]),
    [selected, select] = useState(),
    [mode, open] = useState(""),
    [error, fail] = useState(""),
    [query, search] = useState(""),
    [filter, change] = useState("All"),
    [busy, wait] = useState(true);
  useEffect(() => {
    api()
      .then(set)
      .catch((e) => fail(e.message))
      .finally(() => wait(false));
  }, []);
  const visible = items.filter(
    (i) =>
      i.title.toLowerCase().includes(query.toLowerCase()) &&
      (filter === "All" || status(i) === filter),
  );
  const c = visible.find((i) => i._id === selected) || visible[0],
    path = "/" + c?._id;
  function show(name) {
    fail("");
    open(name);
  }
  async function save(url, method, data) {
    wait(true);
    fail("");
    try {
      const updated = await api(url, method, data);
      set((old) => [
        ...(updated ? [updated] : []),
        ...old.filter((i) => i._id !== (updated?._id || c._id)),
      ]);
      select(updated?._id);
      change("All");
      search("");
      open("");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function submit(data) {
    if (mode === "New claim") return save("", "POST", data);
    if (mode === "Add evidence") return save(path + "/sources", "POST", data);
    return save(path, "PATCH", data);
  }
  return (
    <>
      <nav>
        <div>
          <Layers /> Veridex
        </div>
        <span>Personal workspace</span>
      </nav>
      <main>
        <header>
          <h1>Investigations</h1>
          <button
            className="primary"
            disabled={busy}
            onClick={() => show("New claim")}
          >
            <Plus />
            New claim
          </button>
        </header>
        <div className="stats">
          {[
            ["Claims", items.length],
            ["Sources", items.reduce((n, i) => n + i.sources.length, 0)],
            ["Reviewed", items.filter((i) => i.conclusion).length],
          ].map(([k, n]) => (
            <div key={k}>
              {k}
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        {!mode && error && <p role="alert">{error} Try refreshing.</p>}
        <div className="layout">
          <aside>
            <div className="search">
              <Search />
              <input
                aria-label="Search claims"
                placeholder="Search claims"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <select
              aria-label="Status"
              value={filter}
              onChange={(e) => change(e.target.value)}
            >
              {["All", "Draft", "In review", "Reviewed"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            {visible.map((i) => (
              <button
                className={i === c ? "active row" : "row"}
                key={i._id}
                onClick={() => select(i._id)}
              >
                {i.title}
                <small>
                  {status(i)} · {i.sources.length} sources
                </small>
              </button>
            ))}
          </aside>
          <div className="detail">
            {!c ? (
              <div className="empty">
                <Network />
                <h2>
                  {busy
                    ? "Loading…"
                    : items.length
                      ? "No matching claims"
                      : "Start with a claim"}
                </h2>
                <p>
                  {items.length
                    ? "Try a different search or status."
                    : "Create a claim, compare sources and record your conclusion."}
                </p>
              </div>
            ) : (
              <>
                <header>
                  <small>{status(c)}</small>
                  <div>
                    <button
                      aria-label="Edit claim"
                      onClick={() => show("Edit claim")}
                    >
                      <Pencil />
                    </button>
                    <button
                      aria-label="Delete claim"
                      onClick={() =>
                        confirm("Delete this claim and all evidence?") &&
                        save(path, "DELETE")
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                </header>
                <h2 className="title">{c.title}</h2>
                <div className="actions">
                  <button
                    className="primary"
                    onClick={() => show("Add evidence")}
                  >
                    <Plus />
                    Add evidence
                  </button>
                  <button
                    disabled={!c.sources.length}
                    onClick={() => show("Review claim")}
                  >
                    <Check />
                    Review claim
                  </button>
                </div>
                {c.conclusion && (
                  <blockquote>
                    <b>Conclusion</b>
                    <p>{c.conclusion}</p>
                  </blockquote>
                )}
                <Evidence
                  claim={c}
                  remove={(s) =>
                    confirm("Remove source and clear any conclusion?") &&
                    save(path + "/sources/" + s._id, "DELETE")
                  }
                />
              </>
            )}
          </div>
        </div>
      </main>
      {mode && (
        <Editor
          {...{ mode, claim: c, submit, error, busy }}
          close={() => show("")}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
