import React, { useEffect, useRef, useState } from "react";
import {
  Workflow,
  Swords,
  Grid2X2,
  Radar,
  Timer,
  GalleryHorizontalEnd,
  Maximize2,
  Minimize2,
  ArrowLeft,
  ArrowRight,
  Link2,
  CornerDownRight,
  Check,
} from "lucide-react";
import { outline } from "../shared/argument";
import DebateRadar from "./DebateRadar";
import DebateFlow from "./DebateFlow";
import DebateTimeline from "./DebateTimeline";
import "./debate.css";

const modes = [
  [
    "Flowchart",
    Workflow,
    "Follow a line of reasoning",
    "Choose a branch to see how a point leads to the next reply.",
    DebateFlow,
  ],
  [
    "Clashes",
    Swords,
    "Prepare for cross-examination",
    "Read each objection alongside its direct rebuttals. Start with the unanswered ones.",
    Clashes,
  ],
  [
    "Matrix",
    Grid2X2,
    "Trace each citation",
    "A mark links a point to a source. Select a numbered column to inspect that source.",
    Matrix,
  ],
  [
    "Radar",
    Radar,
    "Check your coverage",
    "Look for gaps in the case before deciding what to research next.",
    DebateRadar,
  ],
  [
    "Timeline",
    Timer,
    "Plan your speaking time",
    "Choose a time limit and rehearse the argument in order.",
    DebateTimeline,
  ],
  [
    "Cue cards",
    GalleryHorizontalEnd,
    "Rehearse one point at a time",
    "Use the left and right arrow keys to move through the deck.",
    CueCards,
  ],
];

export default function Debate(props) {
  const [mode, setMode] = useState("Flowchart");
  const [focus, setFocus] = useState(false);
  const [, , title, hint, Panel] = modes.find(([name]) => name === mode);
  const section = useRef(null);
  useEffect(() => {
    if (!focus) return;
    const escape = (e) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        setFocus(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [focus]);
  return (
    <section
      className={"debate" + (focus ? " debate-focus" : "")}
      aria-label="Debate preparation"
      ref={section}
    >
      <div className="debate-bar">
        <h2>{focus ? props.claim.title : "Debate views"}</h2>
        <button
          className="secondary"
          onClick={() => {
            setFocus(!focus);
            requestAnimationFrame(() =>
              section.current?.scrollIntoView({ block: "start" }),
            );
          }}
        >
          {focus ? <Minimize2 /> : <Maximize2 />}
          {focus ? "Exit focus" : "Focus mode"}
        </button>
      </div>
      <div className="debate-modes" role="group" aria-label="Debate views">
        {modes.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={mode === name}
            onClick={() => setMode(name)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="debate-guide" aria-live="polite">
        <h3>{title}</h3>
        <p>{hint}</p>
      </div>
      <Panel {...props} />
    </section>
  );
}
function Citations({ claim, point, open }) {
  return (
    <div className="debate-refs">
      {claim.sources.map(
        (s, i) =>
          point.sourceIds.includes(s._id) && (
            <button key={s._id} onClick={() => open("Source details", s)}>
              <Link2 />[{i + 1}] {s.title}
            </button>
          ),
      )}
    </div>
  );
}
function Clashes({ claim, open, isExample, copy }) {
  const rows = outline(claim.points);
  const objections = rows
    .filter((r) => r.point.kind === "Counterclaim")
    .map((r) => ({
      ...r,
      answers: r.replies.filter((p) => p.kind === "Rebuttal"),
    }))
    .sort((a, b) => Number(!!a.answers.length) - Number(!!b.answers.length));
  const [onlyOpen, setOnlyOpen] = useState(false);
  const remaining = objections.filter((r) => !r.answers.length);
  if (!objections.length)
    return (
      <div className="debate-blank">
        Add a counterclaim in Argument map to compare it with your response.
      </div>
    );
  return (
    <div className="debate-clashes">
      <div className="clash-filters">
        <strong>
          {remaining.length} of {objections.length} unanswered
        </strong>
        <label>
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
          />
          Unanswered only
        </label>
      </div>
      {onlyOpen && !remaining.length && (
        <p>
          Every objection has a direct rebuttal. Check whether each one
          addresses the evidence.
        </p>
      )}
      {(onlyOpen ? remaining : objections).map(({ number, point, answers }) => (
        <article className="clash-pair" key={point._id}>
          <div>
            <small>Objection {number}</small>
            <p>{point.text}</p>
            <Citations {...{ claim, point, open }} />
          </div>
          <div>
            <small>{answers.length ? "Rebuttal" : "Open question"}</small>
            {answers.length ? (
              answers.map((p) => (
                <div key={p._id}>
                  <p>{p.text}</p>
                  <Citations claim={claim} point={p} open={open} />
                </div>
              ))
            ) : (
              <p>What evidence would answer this objection?</p>
            )}
            {!isExample ? (
              <button
                className="secondary"
                onClick={() => open("Reply", point)}
              >
                <CornerDownRight />
                {answers.length ? "Add another reply" : "Write a rebuttal"}
              </button>
            ) : (
              !answers.length && (
                <button className="secondary" onClick={copy}>
                  Save a copy to reply
                </button>
              )
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
function Matrix({ claim, open, isExample }) {
  const rows = outline(claim.points);
  const [selected, select] = useState(null);
  const used = new Set(rows.flatMap((r) => r.point.sourceIds));
  const active =
    claim.sources.find((s) => s._id === selected) ?? claim.sources[0];
  if (!rows.length || !active)
    return (
      <div className="debate-blank">
        Add evidence and at least one argument point to build the matrix.
      </div>
    );
  const ref = claim.sources.indexOf(active) + 1;
  return (
    <>
      <div className="citation-key">
        <button onClick={() => open("Source details", active)}>
          <Link2 />[{ref}] {active.title}
        </button>
        <span>
          {used.size} of {claim.sources.length} sources cited
        </span>
      </div>
      <div
        className="citation-grid"
        tabIndex={0}
        aria-label="Scrollable citation matrix"
        role="region"
      >
        <table aria-label="Point citations">
          <thead>
            <tr>
              <th scope="col">Point</th>
              {claim.sources.map((s, i) => (
                <th
                  scope="col"
                  key={s._id}
                  className={s === active ? "selected" : ""}
                >
                  <button
                    title={s.title}
                    aria-label={"Select source " + (i + 1) + ", " + s.title}
                    aria-pressed={s === active}
                    onClick={() => select(s._id)}
                  >
                    [{i + 1}]
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ number, point }) => (
              <tr key={point._id}>
                <th scope="row">
                  <small>
                    {number} ·{" "}
                    {point.kind === "Fallacy" ? "Possible fallacy" : point.kind}
                  </small>
                  {point.text}
                  {!point.sourceIds.length &&
                    (isExample ? (
                      <em>Uncited</em>
                    ) : (
                      <button
                        className="matrix-link"
                        onClick={() => open("Edit point", point)}
                      >
                        Link evidence
                      </button>
                    ))}
                </th>
                {claim.sources.map((s, i) => (
                  <td key={s._id} className={s === active ? "selected" : ""}>
                    {point.sourceIds.includes(s._id) ? (
                      <button
                        title={s.title}
                        aria-label={
                          "Open source " + (i + 1) + " for point " + number
                        }
                        onClick={() => open("Source details", s)}
                      >
                        <Check />
                      </button>
                    ) : (
                      "·"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function CueCards({ claim, open }) {
  const rows = outline(claim.points);
  const deck = [
    { label: "Opening", text: claim.title },
    ...(rows.length
      ? rows.map(({ point, number }) => ({
          label:
            number +
            " · " +
            (point.kind === "Fallacy" ? "Possible fallacy" : point.kind),
          text: point.text,
          point,
        }))
      : claim.sources.map((s, i) => ({
          label: "Source " + (i + 1) + " · " + s.kind,
          text: s.note || s.title,
          point: { sourceIds: [s._id] },
        }))),
    {
      label: "Closing",
      text:
        claim.conclusion ||
        "What can you conclude from the evidence, and what remains uncertain?",
    },
  ];
  const [index, setIndex] = useState(0);
  const current = Math.min(index, deck.length - 1);
  const slide = deck[current];
  useEffect(() => {
    function move(e) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        document.querySelector("dialog[open]") ||
        e.target.matches("input, textarea, select")
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) =>
          Math.max(
            0,
            Math.min(deck.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)),
          ),
        );
      }
    }
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  }, [deck.length]);
  return (
    <div className="cue-deck">
      <div className="cue-slide" aria-live="polite" aria-atomic="true">
        <div key={current}>
          <small>{slide.label}</small>
          <p>{slide.text}</p>
          {slide.point && (
            <Citations claim={claim} open={open} point={slide.point} />
          )}
        </div>
      </div>
      <div className="cue-footer">
        <button
          className="secondary"
          disabled={!current}
          onClick={() => setIndex(current - 1)}
        >
          <ArrowLeft />
          Back
        </button>
        <span>
          {current + 1} / {deck.length}
        </span>
        <button
          className="primary"
          onClick={() => setIndex((current + 1) % deck.length)}
        >
          {current === deck.length - 1 ? "Restart" : "Next"}
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
