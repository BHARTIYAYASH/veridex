import React, { useState } from "react";
import {
  ArrowDown,
  Check,
  CornerDownRight,
  GitFork,
  Link2,
  Plus,
} from "lucide-react";
import { outline } from "../shared/argument";
import "./debate-flow.css";

const role = (point) =>
  point.kind === "Fallacy" ? "Possible fallacy" : point.kind;

const prompts = {
  Support: "What would an opponent question about this evidence?",
  Counterclaim:
    "Can you answer this objection with a source, or should you narrow the claim?",
  Rebuttal: "What part of the objection still stands after this reply?",
  Fallacy:
    "Which assumption needs evidence before you can draw the conclusion?",
};

function Fork({ options, selected, choose }) {
  if (options.length < 2) return null;
  const label = selected.point.parentId
    ? "Choose a reply"
    : "Choose an opening";
  return (
    <div className="flow-fork" role="group" aria-label={label}>
      <span>
        <GitFork />
        {label}
      </span>
      <div>
        {options.map(({ point, number }) => {
          const active = point._id === selected.point._id;
          return (
            <button
              key={point._id}
              aria-pressed={active}
              title={point.text}
              onClick={() => choose(point._id)}
            >
              <strong>
                {number} · {role(point)}
                {active && <Check />}
              </strong>
              <span>{point.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DebateFlow({ claim, open, isExample }) {
  const [choices, setChoices] = useState({});
  const rows = outline(claim.points);
  if (!rows.length)
    return (
      <div className="empty">
        <GitFork />
        <h3>Start a line of reasoning</h3>
        <p>
          {isExample && "Save a copy first. "}
          Add a point, then reply to it with an objection or a rebuttal.
        </p>
        {!isExample && (
          <button className="secondary" onClick={() => open("Add point")}>
            <Plus /> Add point
          </button>
        )}
      </div>
    );

  const byId = new Map(rows.map((row) => [row.point._id, row]));
  const sources = new Map(
    claim.sources.map((s, i) => [s._id, { source: s, ref: i + 1 }]),
  );
  // Keep each fork's selection when stepping away and returning to a branch.
  const path = [];
  let options = rows.filter((row) => !row.point.parentId);
  while (options.length) {
    const parent = options[0].point.parentId || "root";
    const selected =
      options.find((row) => row.point._id === choices[parent]) || options[0];
    path.push({ selected, options, parent });
    options = selected.replies.map((reply) => byId.get(reply._id));
  }

  const last = path.at(-1).selected.point;
  return (
    <div className="debate-flow">
      <div className="trunk">
        <small>Thesis</small>
        <strong>{claim.title}</strong>
      </div>
      <ol className="debate-flow-path" aria-label="Selected line of reasoning">
        {path.map(({ selected, options, parent }) => {
          const { point, number } = selected;
          return (
            <li key={parent}>
              <Fork
                {...{ selected, options }}
                choose={(id) =>
                  setChoices((prev) => ({ ...prev, [parent]: id }))
                }
              />
              <ArrowDown aria-hidden="true" />
              <div className="debate-flow-node" data-kind={point.kind}>
                <div className="node-top">
                  <span>{number}</span>
                  <b data-type={point.kind}>{role(point)}</b>
                </div>
                <p>{point.text}</p>
                <div className="refs">
                  {point.sourceIds.length ? (
                    point.sourceIds.map((id) => {
                      const hit = sources.get(id);
                      return (
                        hit && (
                          <button
                            key={id}
                            onClick={() => open("Source details", hit.source)}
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
              </div>
            </li>
          );
        })}
      </ol>
      <div className="flow-prompt">
        <div aria-live="polite" aria-atomic="true">
          <b>Practice question · After point {path.at(-1).selected.number}</b>
          <p>{prompts[last.kind]}</p>
        </div>
        {!isExample && (
          <button className="secondary" onClick={() => open("Reply", last)}>
            <CornerDownRight /> Add a reply
          </button>
        )}
      </div>
    </div>
  );
}
