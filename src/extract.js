export const passageLimit = 32000;
export const selectionLimit = 12;

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
const cues = [
  [
    "Fallacy",
    /\b(everyone knows|only (?:an? )?(?:idiot|fool)|either\b.+?\bor|no true)\b/i,
  ],
  [
    "Counterclaim",
    /\b(however|but|yet|although|despite|instead|contradicts?|disagree|on the other hand|in contrast|nevertheless)\b/i,
  ],
];

export function extract(text) {
  if (!text.trim()) throw new Error("Enter a passage first.");
  if (text.length > passageLimit)
    throw new Error("Shorten the passage to 32,000 characters or fewer.");
  if (text.includes("\u0000"))
    throw new Error("Choose a plain UTF-8 text file.");

  const rows = [];
  for (const { segment } of sentences.segment(text)) {
    const excerpt = segment.trim();
    if (!excerpt) continue;
    if (rows.length >= 200)
      throw new Error(
        "Review up to 200 sentences at once. Split this passage into sections.",
      );
    if (excerpt.length > 1000)
      throw new Error(
        `Sentence ${rows.length + 1} exceeds 1,000 characters. Split it into shorter passages.`,
      );
    const [kind, pattern] = cues.find(([, rule]) => rule.test(excerpt)) ?? [
      "Support",
    ];
    const cue = pattern?.exec(excerpt)[0];
    rows.push({
      excerpt,
      text: excerpt,
      kind,
      reason: cue
        ? `“${cue}” suggests ${kind.toLowerCase()}.`
        : "No cue found. Defaults to support.",
      selected: false,
    });
  }
  return rows;
}

export function selectedPoints(rows, sourceId) {
  return rows
    .filter((row) => row.selected)
    .map(({ text, kind, excerpt }) => ({
      text: text.trim(),
      kind,
      excerpt,
      parentId: null,
      sourceIds: sourceId ? [sourceId] : [],
    }));
}
