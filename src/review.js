export function material(claim) {
  const notes = claim.sources
    .filter((s) => s.note?.trim())
    .map((s) => ({ ...s, provider: "Saved note" }));
  const excerpts = (claim.points || []).flatMap((p) =>
    p.excerpt
      ? p.sourceIds.map((id) => {
          const s = claim.sources.find((row) => row._id === id);
          return { ...s, provider: "Linked passage", note: p.excerpt };
        })
      : [],
  );
  return [...excerpts, ...notes].filter(
    (s, i, all) =>
      all.findIndex((other) => other.url === s.url && other.note === s.note) ===
      i,
  );
}
export function summarize(items) {
  const supports = items.filter((s) => s.analysis?.stance === "Supports");
  const challenges = items.filter((s) => s.analysis?.stance === "Challenges");
  const unclear = items.length - supports.length - challenges.length;
  const title =
    supports.length && challenges.length
      ? "Conflicting passages"
      : supports.length
        ? "Possible support"
        : challenges.length
          ? "Possible contradiction"
          : "Insufficient evidence";
  return {
    title,
    counts:
      supports.length +
      " supporting · " +
      challenges.length +
      " challenging · " +
      unclear +
      " unclear",
  };
}
export function findings(statement, items) {
  const { title, counts } = summarize(items);
  return [
    "Preliminary evidence check",
    statement,
    title,
    counts,
    "Local AI compared passages only. Verify the original sources before drawing conclusions.",
    "",
    ...items.flatMap((s) => [
      s.analysis.stance + " · " + s.provider,
      s.title,
      s.url,
      s.note,
      "",
    ]),
  ].join("\n");
}
