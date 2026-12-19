import React from "react";
import { ChevronDown, ArrowUpRight } from "lucide-react";
import { coverage } from "./radar";
import "./debate-radar.css";

function Chart({ axes }) {
  const position = (index, ratio) => {
    const radians = (index * 2 * Math.PI) / axes.length;
    return [
      195 + 118 * ratio * Math.sin(radians),
      161 - 118 * ratio * Math.cos(radians),
    ];
  };
  const complete = axes.every(({ ratio }) => ratio !== null);
  return (
    <svg className="coverage-plot" viewBox="0 0 390 322" aria-hidden="true">
      {[1, 0.75, 0.5, 0.25].map((size) => (
        <polygon
          key={size}
          points={axes.map((_, i) => position(i, size)).join(" ")}
        />
      ))}
      {axes.map(({ label, ratio }, i) => (
        <path
          key={label}
          d={"M195,161 L" + position(i, 1)}
          strokeDasharray={ratio === null ? "3 5" : undefined}
        />
      ))}
      {complete && (
        <polygon
          className="coverage-shape"
          points={axes.map(({ ratio }, i) => position(i, ratio)).join(" ")}
        />
      )}
      {axes.map(({ label, ratio }, i) => {
        const [x, y] = position(i, 1.32);
        const [cx, cy] = position(i, ratio);
        const top = i === 0 ? 18 : y - 2;
        return (
          <g key={label}>
            {ratio !== null && (
              <>
                {!complete && (
                  <path className="coverage-ray" d={"M195,161 L" + [cx, cy]} />
                )}
                <circle cx={cx} cy={cy} r="4.5" />
              </>
            )}
            <text x={x} y={top}>
              {label}
            </text>
            <text className="coverage-value" x={x} y={top + 19}>
              {ratio === null ? "—" : Math.round(ratio * 100) + "%"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Metric({ axis, open }) {
  const { label, description, count, total, missing } = axis;
  const summary = (
    <>
      <div>
        <strong>{label}</strong>
        <p>{description}</p>
      </div>
      <b>{total ? count + " / " + total : "N/A"}</b>
    </>
  );
  if (!missing.length) return <div className="coverage-line">{summary}</div>;
  return (
    <details>
      <summary className="coverage-line">
        {summary}
        <ChevronDown aria-hidden="true" />
      </summary>
      <ul>
        {missing.map((item) =>
          item.point ? (
            <li key={item.point._id}>
              <b>{item.number}</b> {item.point.text}
            </li>
          ) : (
            <li key={item._id}>
              <button
                type="button"
                onClick={() => open("Source details", item)}
              >
                {item.title} <ArrowUpRight aria-hidden="true" />
              </button>
            </li>
          ),
        )}
      </ul>
    </details>
  );
}

export default function DebateRadar({ claim, open }) {
  const axes = coverage(claim);
  if (!axes.some(({ total }) => total)) {
    return <p>Add a point or save a source to see coverage here.</p>;
  }
  return (
    <div className="coverage-radar">
      <figure>
        <Chart axes={axes} />
        <figcaption>
          The outer ring represents 100% coverage. Each ring marks 25%.
          {axes.some(({ ratio }) => ratio === null) &&
            " A dash means there are no items to measure."}
        </figcaption>
      </figure>
      <div className="coverage-key">
        <p>
          Coverage tracks preparation only.{" "}
          {axes.some(({ missing }) => missing.length) &&
            "Expand a row to see what’s missing."}
        </p>
        {axes.map((axis) => (
          <Metric axis={axis} open={open} key={axis.label} />
        ))}
      </div>
    </div>
  );
}
