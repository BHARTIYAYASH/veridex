import test from "node:test";
import assert from "node:assert/strict";
import { gaps, outline } from "../shared/argument.js";
import { reportText, status } from "../src/model.js";
import { examples } from "../src/catalog.js";

test("outline orders replies below their parent even when the parent comes last", () => {
  const rebuttal = { _id: "c", parentId: "b", kind: "Rebuttal", sourceIds: [] };
  const objection = {
    _id: "b",
    parentId: "a",
    kind: "Counterclaim",
    sourceIds: ["s"],
  };
  const root = { _id: "a", parentId: null, kind: "Support", sourceIds: ["s"] };
  const points = [rebuttal, objection, root];
  assert.deepEqual(
    outline(points).map((r) => [r.number, r.point._id]),
    [
      ["1", "a"],
      ["1.1", "b"],
      ["1.1.1", "c"],
    ],
  );
  assert.deepEqual(
    gaps(points).map((g) => g.rows.length),
    [1, 0, 0],
  );
  assert.equal(gaps([root, objection])[1].rows.length, 1);
  assert.equal(status({ points, sources: [] }), "In review");
});
test("export preserves the route from a rebuttal to the numbered source", () => {
  const example = examples[0];
  const report = reportText(example);
  assert.match(report, /1\.1\.1 Rebuttal .*\nSources: \[4\]/);
  assert.ok(report.includes(example.sources[3].url));
  assert.match(report, /Unanswered objections: 2/);
  assert.match(report, /Missing citations: 1\.1\.1\.1/);
  assert.equal(
    reportText({ title: "Draft", sources: [] }).includes("undefined"),
    false,
  );
});
