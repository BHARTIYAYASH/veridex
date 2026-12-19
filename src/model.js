import { outline, gaps } from "../shared/argument.js";
export const categories = [
  { kind: "Supports", color: "var(--green)" },
  { kind: "Challenges", color: "var(--red)" },
  { kind: "Context", color: "var(--blue)" },
];
export function status(c) {
  return c.conclusion
    ? "Reviewed"
    : c.sources.length || c.points?.length
      ? "In review"
      : "Draft";
}
export function domain(s) {
  return new URL(s.url).hostname.replace(/^www\./, "");
}
export async function api(path = "", method = "GET", data) {
  const response = await fetch("/api/claims" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return;
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Could not reach the claims API. Check the server and retry.");
  const result = await response.json();
  if (!response.ok) throw Error(result.message);
  return result;
}
export function reportText(c) {
  const refs = new Map(c.sources.map((s, i) => [s._id, i + 1]));
  const points = outline(c.points).flatMap(({ number, point }) => [
    number +
      " " +
      (point.kind === "Fallacy" ? "Possible fallacy" : point.kind) +
      " — " +
      point.text,
    ...(point.excerpt ? ["Passage: " + point.excerpt] : []),
    point.sourceIds.length
      ? "Sources: " +
        point.sourceIds.map((id) => "[" + refs.get(id) + "]").join(", ")
      : "No citation linked",
    "",
  ]);
  return [
    c.title,
    status(c) + " • " + c.sources.length + " sources",
    "",
    "Conclusion",
    c.conclusion || "Pending review",
    "",
    ...(points.length
      ? [
          "Argument map",
          ...points,
          "Review checks",
          ...gaps(c.points).map(
            (g) =>
              g.label +
              ": " +
              (g.rows.map((r) => r.number).join(", ") || "None"),
          ),
          "",
        ]
      : []),
    "References",
    ...c.sources.flatMap((s, i) => [
      i + 1 + ". " + s.title + " [" + s.kind + "]",
      s.url,
      s.note || "",
      "",
    ]),
  ].join("\n");
}
export function download(c) {
  const report = reportText(c);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([report], { type: "text/plain;charset=utf-8" }),
  );
  link.download =
    "Veridex-" +
    (c.title.replace(/[^a-z0-9]+/gi, "-").slice(0, 50) || "claim") +
    ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
