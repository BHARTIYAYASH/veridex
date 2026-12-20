import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Search,
  ChevronRight,
  PanelLeft,
  Download,
  Copy,
  Pencil,
  Trash2,
  Menu,
  X,
  SlidersHorizontal,
  BookOpen,
  FolderOpen,
  CheckCheck,
  Check,
  Layers,
  Ellipsis,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import Landscape from "./Landscape";
import { examples } from "./catalog";
import { api, status, download } from "./model";
import Evidence from "./Evidence";
import { Investigation } from "./Reasoning";
import PointDialog from "./PointDialog";
import Passage from "./Passage";
import Editor from "./Editor";

function Logo() {
  return (
    <div className="brand">
      <svg viewBox="0 0 38 36" fill="currentColor" aria-hidden="true">
        <path d="M0 3h9l10 19-4.5 8.5zM13 3h10l-5 9.5zM28 3h9L21 34h-5z" />
      </svg>
      Veridex
    </div>
  );
}

function Library({
  items,
  isExample,
  switchLibrary,
  selected,
  select,
  close,
  start,
  searchRef,
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All claims");
  const visible = items.filter(
    (c) =>
      (filter === "All claims" || status(c) === filter) &&
      [
        c.title,
        c.conclusion,
        ...c.sources.flatMap((s) => [s.title, s.note, s.url]),
        ...(c.points || []).flatMap((p) => [p.text, p.excerpt]),
      ].some((value) =>
        value?.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  return (
    <>
      <div className="side-head">
        <Logo />
        <button
          className="mobile icon"
          onClick={close}
          aria-label="Close library"
        >
          <X />
        </button>
      </div>
      <button className="new" onClick={start}>
        <Plus />
        New claim
      </button>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Search workspace"
          aria-label="Search claims"
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {!query && <kbd>/</kbd>}
      </label>
      <div className="side-label">
        <span>
          {isExample ? "Examples" : "My claims"} · {visible.length}
        </span>
        <label className="filter">
          {filter !== "All claims" ? filter : "Filter"}
          <SlidersHorizontal />
          <select
            aria-label="Status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All claims", "In review", "Reviewed", "Draft"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="claims">
        {visible.map((c) => (
          <button
            key={c._id}
            className="claim"
            aria-current={selected?._id === c._id ? "true" : undefined}
            onClick={() => select(c)}
          >
            <span>{c.title}</span>
            <small>
              <i data-status={status(c)} />
              {status(c)}
              <em>·</em>
              {c.sources.length} {c.sources.length === 1 ? "source" : "sources"}
            </small>
          </button>
        ))}
        {!visible.length && (
          <div className="side-empty">
            {items.length ? (
              <>
                <p>No matching claims</p>
                <button
                  onClick={() => {
                    setQuery("");
                    setFilter("All claims");
                  }}
                >
                  Clear filters
                </button>
              </>
            ) : (
              <p>Your saved claims will appear here.</p>
            )}
          </div>
        )}
      </div>
      <button className="library-switch" onClick={switchLibrary}>
        {isExample ? <FolderOpen /> : <BookOpen />}
        {isExample ? "My workspace" : "Example library"}
        <ChevronRight />
      </button>
    </>
  );
}

function Workspace({ claim, isExample, open, copy, busy }) {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <section className="masthead">
        <div className="art" aria-hidden="true">
          <Landscape />
        </div>
        <div className="intro">
          <div className="meta">
            <span className="state">
              <i data-status={status(claim)} />
              {status(claim)}
            </span>
            <span className="source-count">
              <Layers />
              {claim.sources.length}{" "}
              {claim.sources.length === 1 ? "source" : "sources"}
            </span>
          </div>
          <h1>{claim.title}</h1>
          <div className="actions">
            {isExample ? (
              <>
                <button className="primary" disabled={busy} onClick={copy}>
                  <Copy />
                  Save a copy
                </button>
                <button
                  className="secondary"
                  onClick={() => open("About this example")}
                >
                  <BookOpen />
                  About example
                </button>
              </>
            ) : (
              <>
                <button
                  className="primary"
                  onClick={() => open("Add evidence")}
                >
                  <Plus />
                  Add evidence
                </button>
                <button
                  className="secondary"
                  disabled={!claim.sources.length}
                  title={
                    !claim.sources.length
                      ? "Add a source to review this claim"
                      : undefined
                  }
                  onClick={() => open("Review claim")}
                >
                  <CheckCheck />
                  {claim.conclusion ? "Edit review" : "Review claim"}
                </button>
                <button
                  className="secondary icon"
                  aria-label="Claim actions"
                  aria-expanded={menu}
                  onClick={() => setMenu(!menu)}
                >
                  <Ellipsis />
                </button>
                {menu && (
                  <>
                    <button
                      tabIndex={-1}
                      className="dismiss"
                      aria-label="Close actions"
                      onClick={() => setMenu(false)}
                    />
                    <div
                      className="actions-menu"
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setMenu(false);
                      }}
                    >
                      <button
                        onClick={() => {
                          setMenu(false);
                          open("Edit claim");
                        }}
                      >
                        <Pencil />
                        Edit claim
                      </button>
                      <button
                        className="danger"
                        onClick={() => {
                          setMenu(false);
                          open("Delete claim");
                        }}
                      >
                        <Trash2 />
                        Delete claim
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </section>
      <Investigation {...{ claim, open, isExample, copy }}>
        <Evidence
          claim={claim}
          onSelect={(source) => open("Source details", source)}
          onAdd={() => open("Add evidence")}
          isExample={isExample}
          onReview={() => open("Review claim")}
        />
      </Investigation>
    </>
  );
}

function App() {
  const [records, setRecords] = useState(null),
    [sample, setSample] = useState(false),
    [id, setId] = useState(""),
    [modal, setModal] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [message, notify] = useState(""),
    [collapsed, collapse] = useState(false),
    [drawer, setDrawer] = useState(false);
  const searchRef = useRef(null);
  // A slow copy can finish after the user opens another editor or claim.
  const viewRevision = useRef(0);
  const items = sample ? examples : records || [];
  const claim = items.find((c) => c._id === id) || items[0];
  const path = claim ? "/" + claim._id : "";
  const close = () => setDrawer(false);
  function open(mode, source) {
    viewRevision.current++;
    setError("");
    close();
    setModal(mode ? { mode, source } : null);
  }
  function choose(isExample, nextId = "") {
    viewRevision.current++;
    setId(nextId);
    setSample(isExample);
    close();
    setError("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    api()
      .then((rows) => {
        setRecords(rows);
        setSample(!rows.length);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    const shortcuts = (e) => {
      if (modal || document.querySelector(".debate-focus")) return;
      if (e.key === "Escape") close();
      if (e.key === "/" && !e.target.matches("input,textarea,select")) {
        e.preventDefault();
        collapse(false);
        if (window.innerWidth <= 860) setDrawer(true);
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [modal]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  async function save(url, method, data, notice) {
    if (busy) return;
    const startedIn = viewRevision.current;
    setBusy(true);
    setError("");
    try {
      const updated = await api(url, method, data);
      setRecords((rows) => [
        ...(updated ? [updated] : []),
        ...rows.filter((c) => c._id !== (updated?._id || claim._id)),
      ]);
      if (startedIn === viewRevision.current) {
        if (sample || updated?._id !== claim?._id) choose(false, updated?._id);
        open(null);
      }
      notify(notice);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function submit(data) {
    switch (modal.mode) {
      case "Extract points":
      case "Add point":
      case "Reply":
        return save(
          path + "/points",
          "POST",
          { points: Array.isArray(data) ? data : [data] },
          "Argument map updated",
        );
      case "Edit point":
        return save(
          path + "/points/" + modal.source._id,
          "PUT",
          data,
          "Point updated",
        );
      case "Delete point":
        return save(
          path + "/points/" + modal.source._id,
          "DELETE",
          undefined,
          "Point removed",
        );
      case "New claim":
        return save("", "POST", data, "Claim created");
      case "Edit source":
        return save(
          path + "/sources/" + modal.source._id,
          "PUT",
          data,
          "Source updated",
        );
      case "Save source":
      case "Add evidence":
        return save(path + "/sources", "POST", data, "Evidence added");
      case "Delete claim":
        return save(path, "DELETE", undefined, "Claim deleted");
      case "Remove source":
        return save(
          path + "/sources/" + modal.source._id,
          "DELETE",
          undefined,
          "Source removed",
        );
      case "Review claim":
      case "Edit claim":
        return save(path, "PATCH", data, "Changes saved");
    }
  }
  if (!records)
    return (
      <div className="loading">
        <Logo />
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="primary" onClick={() => location.reload()}>
              Try again
            </button>
          </>
        ) : (
          "Opening workspace…"
        )}
      </div>
    );
  return (
    <div
      className={
        "shell" + (collapsed ? " collapsed" : "") + (drawer ? " drawer" : "")
      }
    >
      {drawer && (
        <button
          className="veil"
          aria-label="Dismiss navigation"
          onClick={close}
        />
      )}
      <aside aria-label="Claim library">
        <Library
          key={claim?._id || "empty"}
          {...{ items, selected: claim, isExample: sample, close, searchRef }}
          start={() => open("New claim")}
          select={(c) => choose(sample, c._id)}
          switchLibrary={() => choose(!sample)}
        />
      </aside>
      <main>
        <header className="top">
          <div className="crumb">
            <button
              className="desktop icon"
              aria-label="Toggle sidebar"
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
            </button>
            <button
              className="mobile icon"
              aria-label="Open library"
              onClick={() => setDrawer(true)}
            >
              <Menu />
            </button>
            <span>{sample ? "Example library" : "My workspace"}</span>
            {claim && (
              <>
                <ChevronRight />
                <strong>Claim details</strong>
              </>
            )}
          </div>
          <div className="tools">
            {claim && (
              <button
                onClick={() => download(claim)}
                aria-label="Export report"
              >
                <Download />
                <span>Export report</span>
              </button>
            )}
            <button
              className="mobile icon"
              aria-label="Create claim"
              onClick={() => open("New claim")}
            >
              <Plus />
            </button>
          </div>
        </header>
        {error && !modal && <p role="alert">{error}</p>}
        {claim ? (
          <Workspace
            key={claim._id}
            {...{ claim, isExample: sample, busy, open }}
            copy={() =>
              save(
                "/examples/" + claim._id,
                "POST",
                undefined,
                "Copy saved to your workspace",
              )
            }
          />
        ) : (
          <section className="masthead blank">
            <div className="art">
              <Landscape />
            </div>
            <div className="intro">
              <h1>What would you like to investigate?</h1>
              <p>
                Start with a claim, then collect evidence for and against it.
              </p>
              <div className="actions">
                <button className="primary" onClick={() => open("New claim")}>
                  <Plus />
                  Create a claim
                </button>
                <button className="secondary" onClick={() => choose(true)}>
                  See examples
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
      {modal?.mode === "Extract points" ? (
        <Passage
          claim={claim}
          create={submit}
          close={() => open(null)}
          {...{ busy, error }}
        />
      ) : ["Add point", "Edit point", "Delete point", "Reply"].includes(
          modal?.mode,
        ) ? (
        <PointDialog {...modal} {...{ claim, busy, submit, error, open }} />
      ) : (
        modal && (
          <Editor
            key={modal.mode}
            {...modal}
            {...{ claim, busy, submit, error, isExample: sample, open }}
          />
        )
      )}
      {message && (
        <div role="status" className="toast">
          <Check />
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
