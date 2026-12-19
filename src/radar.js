import { outline } from "../shared/argument.js";

function measure(label, description, items, covered) {
  const missing = items.filter((item) => !covered(item));
  const count = items.length - missing.length;
  return {
    label,
    description,
    missing,
    count,
    total: items.length,
    ratio: items.length ? count / items.length : null,
  };
}

export function coverage({ points = [], sources = [] }) {
  const rows = outline(points);
  const objections = rows.filter(({ point }) => point.kind === "Counterclaim");
  const saved = new Set(sources.map((source) => source._id));
  const cited = new Set(points.flatMap((point) => point.sourceIds));
  return [
    measure("Citations", "Points linked to a saved source", rows, ({ point }) =>
      point.sourceIds.some((id) => saved.has(id)),
    ),
    measure(
      "Replies",
      "Objections with a direct rebuttal",
      objections,
      ({ replies }) => replies.some((reply) => reply.kind === "Rebuttal"),
    ),
    measure("Excerpts", "Points with a recorded passage", rows, ({ point }) =>
      point.excerpt?.trim(),
    ),
    measure("Links", "Saved sources cited by a point", sources, (source) =>
      cited.has(source._id),
    ),
    measure("Notes", "Saved sources with a note", sources, (source) =>
      source.note?.trim(),
    ),
  ];
}
