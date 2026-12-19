import test from "node:test";
import assert from "node:assert/strict";
import { coverage } from "../src/radar.js";
import { examples } from "../src/catalog.js";

test("radar keeps unavailable axes separate from measured zero", () => {
  assert.ok(coverage({}).every(({ ratio }) => ratio === null));
  assert.deepEqual(
    coverage(examples[1]).map(({ ratio }) => ratio),
    [null, null, null, 0, 1],
  );
});

test("radar identifies the unresolved objection and unused sources", () => {
  const axes = coverage(examples[0]);
  assert.deepEqual(
    axes.map(({ ratio }) => ratio),
    [4 / 5, 1 / 2, 0, 4 / 6, 1],
  );
  assert.equal(axes[1].missing[0].number, "2");
  assert.deepEqual(
    axes[3].missing.map(({ _id }) => _id),
    ["s5", "s6"],
  );
});

test("repeated citations count each source once and blank text does not count", () => {
  const sources = [{ _id: "a", note: "  " }, { _id: "b" }];
  const points = ["1", "2"].map((_id) => ({
    _id,
    sourceIds: ["a"],
    excerpt: " ",
  }));
  assert.deepEqual(
    coverage({ points, sources }).map(({ ratio }) => ratio),
    [1, null, 0, 1 / 2, 0],
  );
});
