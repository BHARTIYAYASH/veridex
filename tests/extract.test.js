import test from "node:test";
import assert from "node:assert/strict";
import { extract, selectedPoints } from "../src/extract.js";

test("sentence boundaries preserve decimals, newlines and unfinished final thoughts", () => {
  const rows = extract(
    "  Sales rose 3.5%. However, costs doubled!\nEveryone knows why",
  );
  assert.deepEqual(
    rows.map((row) => row.excerpt),
    ["Sales rose 3.5%.", "However, costs doubled!", "Everyone knows why"],
  );
  assert.deepEqual(
    rows.map((row) => row.kind),
    ["Support", "Counterclaim", "Fallacy"],
  );
  assert.match(rows[1].reason, /However/);
  assert.deepEqual(selectedPoints(rows), []);
});

test("only chosen sentences become points and edited text leaves the excerpt intact", () => {
  const rows = extract("Trees grow. But the soil is dry.");
  Object.assign(rows[1], {
    selected: true,
    kind: "Support",
    text: "  Dry soil  ",
  });
  assert.deepEqual(selectedPoints(rows, "ref"), [
    {
      text: "Dry soil",
      kind: "Support",
      parentId: null,
      sourceIds: ["ref"],
      excerpt: "But the soil is dry.",
    },
  ]);
  assert.deepEqual(selectedPoints(rows)[0].sourceIds, []);
});

test("oversize passages and sentences fail explicitly without partial results", () => {
  assert.throws(() => extract("  "), /passage/);
  assert.throws(() => extract("A".repeat(32001)), /32,000/);
  assert.throws(() => extract("Hello. " + "B".repeat(1001)), /Sentence 2/);
  assert.throws(() => extract("Hello. ".repeat(201)), /200/);
  assert.throws(() => extract("a\u0000b"), /UTF-8/);
  assert.equal(extract("A".repeat(1000))[0].excerpt.length, 1000);
});
