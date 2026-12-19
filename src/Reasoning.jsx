import React, { useState } from "react";
import {
  Pencil,
  Trash2,
  CornerDownRight,
  Plus,
  TextQuote,
  History,
  BookOpen,
  GitFork,
  Presentation,
  ArrowRight,
  Link2,
  Search,
} from "lucide-react";
import { outline, gaps } from "../shared/argument";
import "./reasoning.css";
import Research from "./Research";
import Debate from "./Debate";

const views = [
  ["Evidence", BookOpen],
  ["Argument map", GitFork],
  ["Debate", Presentation],
  ["Research", Search],
  ["History", History],
];
export function Investigation({ claim, open, isExample, copy, children }) {
  const [view, change] = useState("Evidence");
  return (
    <>
      <nav className="views" aria-label="Investigation views">
        {views.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={name === view}
            onClick={() => change(name)}
          >
            <Icon />
            {name}
            {name === "Argument map" && !!claim.points?.length && (
              <span>{claim.points.length}</span>
            )}
          </button>
        ))}
      </nav>
      <Research
        active={view === "Research"}
        key={claim.title}
        {...{ claim, open, isExample, copy }}
      />
      {view === "Research" ? null : view === "Evidence" ? (
        children
      ) : view === "Debate" ? (
        <Debate {...{ claim, open, isExample, copy }} />
      ) : view === "History" ? (
        <ReviewHistory {...{ claim, open, isExample }} />
      ) : (
        <ArgumentTree {...{ claim, open, isExample, copy }} />
      )}
    </>
  );
}

function ReviewHistory({ claim, open, isExample }) {
  return (
    <section className="journal">
      <h2>Review history</h2>
      <div className="decision">
        <h3>Current conclusion</h3>
        <p>
          {claim.conclusion ||
            "No current conclusion. Changes to the claim, evidence or reasoning reopen the review."}
        </p>
        {!isExample && !!claim.sources.length && (
          <button className="secondary" onClick={() => open("Review claim")}>
            {claim.conclusion ? "Edit review" : "Review claim"}
          </button>
        )}
      </div>
      {claim.history?.length ? (
        claim.history.map((entry) => (
          <div className="decision" key={entry._id}>
            <small>
              {new Date(entry.at).toLocaleString()} · {entry.reason}
            </small>
            <h3>{entry.title}</h3>
            <p>{entry.conclusion}</p>
            {!!claim.sources.length && (
              <button
                className="secondary"
                onClick={() => open("Review claim", entry)}
              >
                Use as draft
              </button>
            )}
          </div>
        ))
      ) : (
        <p>
          Earlier conclusions will appear here when you revise a review. Veridex
          keeps the last 20.
        </p>
      )}
    </section>
  );
}

function ArgumentTree({ claim, open, isExample, copy }) {
  const rows = outline(claim.points);
  const checks = gaps(claim.points);
  const [compact, setCompact] = useState(false);
  const [jump, setJump] = useState("");
  const index = new Map(
    claim.sources.map((s, i) => [s._id, { source: s, ref: i + 1 }]),
  );
  const go = (id) => {
    setJump(id);
    document.getElementById("point-" + id)?.focus();
  };
  return (
    <div className="bodygrid reasoning">
      <section>
        <div className="reason-head">
          <h2>Argument map</h2>
          {isExample ? (
            <button className="secondary" onClick={copy}>
              Copy to edit
            </button>
          ) : (
            <div>
              <button
                className="secondary"
                onClick={() => open("Extract points")}
              >
                <TextQuote />
                Extract points
              </button>
              <button className="primary" onClick={() => open("Add point")}>
                <Plus />
                Add point
              </button>
            </div>
          )}
        </div>
        {!rows.length ? (
          <div className="empty">
            <GitFork />
            <h3>Build the case</h3>
            <p>
              {isExample
                ? "Save a copy to start mapping."
                : "Add a reason or objection, or select sentences from a passage. Link each point to its sources."}
            </p>
          </div>
        ) : (
          <>
            <div className="trunk">
              <small>Thesis</small>
              <strong>{claim.title}</strong>
            </div>
            <ol className={"tree" + (compact ? " compact" : "")}>
              {rows.map(({ point: p, depth, number, replies }) => (
                <li
                  key={p._id}
                  id={"point-" + p._id}
                  tabIndex="-1"
                  style={{ "--depth": Math.min(depth, 5) }}
                  className={jump === p._id ? "highlight" : ""}
                  onBlur={() => setJump("")}
                >
                  <div className="node-top">
                    <span>{number}</span>
                    <b data-type={p.kind}>
                      {p.kind === "Fallacy" ? "Possible fallacy" : p.kind}
                    </b>
                    {!isExample && (
                      <div className="node-tools">
                        <button
                          aria-label={"Reply to point " + number}
                          title="Reply"
                          onClick={() => open("Reply", p)}
                        >
                          <CornerDownRight />
                          Reply
                        </button>
                        <button
                          aria-label={"Edit point " + number}
                          title="Edit point"
                          onClick={() => open("Edit point", p)}
                        >
                          <Pencil />
                        </button>
                        <button
                          aria-label={"Delete point " + number}
                          disabled={!!replies.length}
                          title={
                            replies.length
                              ? "Move or delete replies first"
                              : "Delete point"
                          }
                          onClick={() => open("Delete point", p)}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    )}
                  </div>
                  <p>{p.text}</p>
                  {!compact && p.excerpt && (
                    <blockquote>{p.excerpt}</blockquote>
                  )}
                  {!compact && (
                    <div className="refs">
                      {p.sourceIds.length ? (
                        p.sourceIds.map((id) => {
                          const hit = index.get(id);
                          return (
                            hit && (
                              <button
                                key={id}
                                onClick={() =>
                                  open("Source details", hit.source)
                                }
                              >
                                <Link2 />[{hit.ref}] {hit.source.title}
                              </button>
                            )
                          );
                        })
                      ) : (
                        <small>No citation linked</small>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      <div className="check-rail">
        <section className="checks">
          <h3>Review checks</h3>
          <p>Select a point to inspect it.</p>
          {checks.map((group) => (
            <div key={group.label}>
              <div>
                <span>{group.label}</span>
                <b>{group.rows.length}</b>
              </div>
              {group.rows.map(({ point, number }) => (
                <button
                  key={point._id}
                  onClick={() => go(point._id)}
                  title={point.text}
                >
                  § {number}
                </button>
              ))}
            </div>
          ))}
        </section>
        {!!rows.length && (
          <label className="density">
            <input
              type="checkbox"
              checked={compact}
              onChange={() => setCompact(!compact)}
            />
            Compact outline
          </label>
        )}
        {!isExample && (
          <button
            className="review-action"
            onClick={() =>
              open(claim.sources.length ? "Review claim" : "Add evidence")
            }
          >
            {claim.sources.length ? "Write a conclusion" : "Add a source"}
            <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
