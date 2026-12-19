import React, { useEffect, useState } from "react";
import { Link2, Pause, Play, RotateCcw } from "lucide-react";
import { outline } from "../shared/argument";
import "./debate-timeline.css";

const stamp = (seconds) =>
  Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

function speakingNotes(claim) {
  const sources = new Map(claim.sources.map((s) => [s._id, s]));
  const rows = outline(claim.points);
  if (!rows.length)
    return claim.sources.map((source) => ({
      label: source.kind,
      text: source.note || source.title,
      sources: [source],
      color: { Supports: "green", Challenges: "red", Context: "blue" }[
        source.kind
      ],
    }));
  return rows.map(({ point, number, replies }) => ({
    label:
      (point.kind === "Fallacy" ? "Possible fallacy" : point.kind) +
      " · § " +
      number,
    text: point.text,
    sources: point.sourceIds.map((id) => sources.get(id)).filter(Boolean),
    challenge:
      point.kind === "Counterclaim" &&
      !replies.some((p) => p.kind === "Rebuttal"),
    color: {
      Support: "green",
      Counterclaim: "red",
      Rebuttal: "blue",
      Fallacy: "muted",
    }[point.kind],
  }));
}

function Rehearsal({ cues, total, open }) {
  const [elapsed, setElapsed] = useState(0);
  const [start, setStart] = useState(null);
  const running = start !== null;
  const finished = elapsed === total;
  useEffect(() => {
    if (start === null) return;
    const timer = setInterval(() => {
      const seconds = Math.floor((performance.now() - start) / 1000);
      setElapsed(Math.min(seconds, total));
      if (seconds >= total) setStart(null);
    }, 200);
    return () => clearInterval(timer);
  }, [start, total]);
  function toggle() {
    if (finished) setElapsed(0);
    setStart(
      running ? null : performance.now() - (finished ? 0 : elapsed * 1000),
    );
  }

  return (
    <>
      <div className="speech-controls">
        <strong role="timer">
          {finished ? "Time’s up" : stamp(total - elapsed) + " left"}
        </strong>
        <button className="primary" onClick={toggle}>
          {running ? <Pause /> : <Play />}
          {running
            ? "Pause"
            : finished
              ? "Start again"
              : elapsed
                ? "Resume"
                : "Start rehearsal"}
        </button>
        <button
          className="secondary icon"
          title="Reset timer"
          aria-label="Reset timer"
          onClick={() => {
            setStart(null);
            setElapsed(0);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="speech-track" aria-hidden="true">
        {cues.map((cue) => (
          <span
            key={cue.at}
            style={{
              flex: cue.end - cue.at,
              background: "var(--" + cue.color + ")",
            }}
          />
        ))}
        <i style={{ left: (100 * elapsed) / total + "%" }} />
      </div>
      <div className="speech-ticks" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i}>{stamp((i * total) / 4)}</span>
        ))}
      </div>
      <ol className="speech-notes">
        {cues.map(({ label, text, sources, at, end, color, challenge }) => (
          <li
            key={at}
            style={{ "--cue": "var(--" + color + ")" }}
            aria-current={
              (running || elapsed > 0) && elapsed >= at && elapsed < end
                ? "step"
                : undefined
            }
          >
            <span className="speech-time">{stamp(at)}</span>
            <div>
              <div className="speech-meta">
                <b>{label}</b>
                <span>{stamp(end - at)}</span>
              </div>
              <p>{text}</p>
              {challenge && (
                <small>
                  No rebuttal yet. Explain how this limits your claim.
                </small>
              )}
              {sources?.map((source) => (
                <button
                  key={source._id}
                  onClick={() => open("Source details", source)}
                >
                  <Link2 />
                  {source.title}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function DebateTimeline({ claim, open, isExample }) {
  const [minutes, setMinutes] = useState(5);
  const [pass, setPass] = useState(0);
  const notes = speakingNotes(claim);
  if (!notes.length)
    return (
      <p className="speech-empty">
        {isExample
          ? "Save a copy and add evidence or a point to plan a speech."
          : "Add a source in Evidence or a point in Argument map to plan a speech."}
      </p>
    );
  const total = minutes * 60;
  // Reserve 15% for each bookend and allow at least 20 seconds per body cue.
  const reserve = total * 0.15;
  const capacity = Math.floor((total - 2 * reserve) / 20);
  const passes = Math.ceil(notes.length / capacity);
  const current = Math.min(pass, passes - 1);
  const visible = notes.slice(current * capacity, (current + 1) * capacity);
  const boundary = (i) =>
    reserve + Math.round((i * (total - 2 * reserve)) / visible.length);
  const cues = [
    { at: 0, end: reserve, label: "Opening", text: claim.title, color: "pine" },
    ...visible.map((note, i) => ({
      ...note,
      at: boundary(i),
      end: boundary(i + 1),
    })),
    {
      at: total - reserve,
      end: total,
      label: claim.conclusion ? "Closing" : "Closing prompt",
      text:
        claim.conclusion ||
        "Which part of the claim holds up? Name the strongest evidence and one limit.",
      color: "pine",
    },
  ];
  return (
    <div className="speech-plan">
      <div
        className="speech-duration"
        role="group"
        aria-label="Speech duration"
      >
        {[3, 5, 8].map((m) => (
          <button
            key={m}
            aria-pressed={minutes === m}
            onClick={() => {
              if (m !== minutes) {
                setMinutes(m);
                setPass(0);
              }
            }}
          >
            {m} min
          </button>
        ))}
      </div>
      {passes > 1 && (
        <label className="speech-passes">
          Rehearse in {passes} passes
          <select
            value={current}
            onChange={(e) => setPass(Number(e.target.value))}
          >
            {Array.from({ length: passes }, (_, i) => (
              <option key={i} value={i}>
                Cues {i * capacity + 1}–
                {Math.min(notes.length, (i + 1) * capacity)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Rehearsal
        key={[claim._id, minutes, current].join("-")}
        {...{ cues, total, open }}
      />
    </div>
  );
}
