import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Info,
  List,
  Network,
  Plus,
  NotebookPen,
  X,
} from "lucide-react";
import EvidenceMap from "./EvidenceMap";
import { categories, domain } from "./model";

const marks = {
  Supports: ArrowUpRight,
  Challenges: ArrowDownRight,
  Context: Info,
};
function Badge({ kind }) {
  const Mark = marks[kind];
  return (
    <span className={"badge " + kind}>
      <Mark />
      {kind}
    </span>
  );
}

function Breakdown({ sources, filter, toggle }) {
  const rows = categories.map((row) => ({
    ...row,
    count: sources.filter((s) => s.kind === row.kind).length,
  }));
  const total = sources.length;
  const ticks = Array.from({ length: 72 }, (_, index) => {
    const offset = ((index + 0.5) * total) / 72;
    const row =
      offset < rows[0].count
        ? rows[0]
        : offset < rows[0].count + rows[1].count
          ? rows[1]
          : rows[2];
    return (
      <line
        key={index}
        x1="100"
        y1="6"
        x2="100"
        y2="31"
        stroke={total ? row.color : "var(--line)"}
        opacity={filter && filter !== row.kind ? 0.2 : 1}
        strokeWidth="2.65"
        transform={"rotate(" + ((index + 0.5) * 2.5 - 90) + " 100 100)"}
      />
    );
  });
  return (
    <section className="breakdown">
      <h3>Evidence mix</h3>
      <div className="gauge" aria-hidden="true">
        <svg viewBox="0 0 200 104">{ticks}</svg>
        <div>
          <strong>{total}</strong>
          {total === 1 ? "Source" : "Sources"}
        </div>
      </div>
      <div className="legend">
        {rows.map(({ kind, count, color }) => (
          <button
            key={kind}
            aria-label={"Filter " + kind}
            aria-pressed={filter === kind}
            disabled={!count}
            onClick={() => toggle(kind)}
          >
            <i style={{ background: color }} />
            {kind}
            <b>{count}</b>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Evidence({
  claim,
  isExample,
  onSelect,
  onAdd,
  onReview,
}) {
  const [selection, setFilter] = useState(""),
    [map, setMap] = useState(false);
  const filter = claim.sources.some((s) => s.kind === selection)
    ? selection
    : "";
  const toggle = (kind) => setFilter(filter === kind ? "" : kind);
  const sources = claim.sources.filter((s) => !filter || s.kind === filter);
  return (
    <div className="bodygrid">
      <section className="register">
        <div className="register-head">
          <h2>
            Evidence <span>{sources.length}</span>
          </h2>
          <div className="tabs">
            <button
              aria-label="List view"
              aria-pressed={!map}
              onClick={() => setMap(false)}
            >
              <List />
              List
            </button>
            <button
              aria-label="Map view"
              aria-pressed={map}
              onClick={() => setMap(true)}
            >
              <Network />
              Map
            </button>
          </div>
        </div>
        {filter && (
          <button className="reset" onClick={() => setFilter("")}>
            {filter} <X />
          </button>
        )}
        {!sources.length ? (
          <div className="empty">
            <NotebookPen />
            <h3>No evidence yet</h3>
            <p>
              {isExample
                ? "Save a copy to start collecting sources."
                : "Add a source and describe how it relates to your claim."}
            </p>
            {!isExample && (
              <button className="secondary" onClick={onAdd}>
                <Plus />
                Add first source
              </button>
            )}
          </div>
        ) : map ? (
          <EvidenceMap {...{ claim, sources, onSelect }} />
        ) : (
          <div className="source-list">
            {sources.map((s) => (
              <article key={s._id}>
                <button
                  className="source-open"
                  onClick={() => onSelect(s)}
                  aria-label={"Inspect " + s.title}
                >
                  <span className="source-meta">
                    <Badge kind={s.kind} />
                    <span className="publisher">
                      {s.publisher || domain(s)}
                    </span>
                  </span>
                  <strong>{s.title}</strong>
                  {s.note && <span className="excerpt">{s.note}</span>}
                </button>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={"Visit " + s.title}
                  title={domain(s)}
                >
                  <ArrowUpRight />
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
      <div className="insights">
        <Breakdown sources={claim.sources} {...{ filter, toggle }} />
        <section className="review">
          <h3>
            <NotebookPen />
            Conclusion
          </h3>
          <p>
            {claim.conclusion ||
              (isExample
                ? "Save a copy to record your own conclusion."
                : claim.sources.length
                  ? "Review the sources and record your findings."
                  : "Add evidence before reviewing this claim.")}
          </p>
          {!isExample && !!claim.sources.length && (
            <button onClick={onReview}>
              {claim.conclusion ? "Update conclusion" : "Write conclusion"}{" "}
              <ArrowUpRight />
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
