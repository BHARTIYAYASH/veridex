export const pointKinds = ["Support", "Counterclaim", "Rebuttal", "Fallacy"];

export function outline(points = []) {
  const children = new Map();
  for (const point of points) {
    const key = point.parentId || null;
    if (!children.has(key)) children.set(key, []);
    children.get(key).push(point);
  }
  const stack = [{ parentId: null, depth: 0, prefix: "" }];
  const rows = [];
  while (stack.length) {
    const { parentId, depth, prefix, point } = stack.pop();
    const replies = children.get(parentId) || [];
    if (point) rows.push({ point, depth, number: prefix, replies });
    for (let i = replies.length - 1; i >= 0; i--) {
      const child = replies[i];
      stack.push({
        point: child,
        parentId: child._id,
        depth: depth + 1,
        prefix: prefix ? prefix + "." + (i + 1) : String(i + 1),
      });
    }
  }
  return rows;
}
export function gaps(points) {
  const rows = outline(points);
  return [
    {
      label: "Missing citations",
      rows: rows.filter(({ point }) => !point.sourceIds.length),
    },
    {
      label: "Unanswered objections",
      rows: rows.filter(
        ({ point, replies }) =>
          point.kind === "Counterclaim" &&
          !replies.some((p) => p.kind === "Rebuttal"),
      ),
    },
    {
      label: "Possible fallacies",
      rows: rows.filter(({ point }) => point.kind === "Fallacy"),
    },
  ];
}
