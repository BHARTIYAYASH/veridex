import React from "react";
import { ChevronRight } from "lucide-react";
import "./map.css";

import { categories as lanes } from "./model";

function Wires({ ends }) {
  return (
    <svg
      className="branch-wires"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {ends.map(({ key, y, color }) => (
        <path
          key={key}
          d={`M 0 50 C 44 50 56 ${y} 100 ${y}`}
          stroke={color}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

export default function EvidenceMap({ claim, sources, onSelect }) {
  if (!sources.length) return null;
  let row = 0;
  const groups = [];
  for (const { kind, color } of lanes) {
    const entries = sources.filter((source) => source.kind === kind);
    if (!entries.length) continue;
    groups.push({
      key: kind,
      color,
      entries,
      y: ((row + entries.length / 2) * 100) / sources.length,
    });
    row += entries.length;
  }

  return (
    <div className="branch-map">
      <div className="branch-tree" style={{ "--branch-rows": sources.length }}>
        <div className="branch-claim">
          <span>Claim</span>
          <strong title={claim.title}>{claim.title}</strong>
        </div>
        <Wires ends={groups} />
        <div className="branch-lanes">
          {groups.map(({ key, color, entries }) => (
            <div
              key={key}
              className="branch-lane"
              style={{
                "--branch-color": color,
                "--branch-rows": entries.length,
              }}
              role="group"
              aria-label={key}
            >
              <div className="branch-label">
                {key} <span>{entries.length}</span>
              </div>
              <Wires
                ends={entries.map((source, i) => ({
                  key: source._id,
                  y: ((i + 0.5) * 100) / entries.length,
                  color,
                }))}
              />
              <div className="branch-leaves">
                {entries.map((source) => (
                  <button
                    type="button"
                    key={source._id}
                    className="branch-source"
                    title={source.title}
                    onClick={() => onSelect(source)}
                  >
                    <span>{source.title}</span>
                    <ChevronRight aria-hidden="true" size={14} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
