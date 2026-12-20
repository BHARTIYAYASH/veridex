import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../server/app.js";
import { research } from "../server/research.js";
import { classify } from "../server/inference.js";
import { material, summarize, findings } from "../src/review.js";

test("search queries only fixed providers, keeps partial results and strips markup", async () => {
  const hosts = [];
  const { results, warnings } = await research("tree & shade", async (url) => {
    hosts.push(url.hostname);
    if (url.hostname === "en.wikipedia.org") {
      assert.equal(url.searchParams.get("srsearch"), "tree & shade");
      return Response.json({
        query: {
          search: [
            { title: "Shade", snippet: "<b>Heat</b> &amp; shade", pageid: 1 },
          ],
        },
      });
    }
    if (url.hostname === "api.crossref.org")
      return Response.json({
        message: {
          items: [
            { DOI: "10.1/test", title: ["Climate"] },
            { DOI: "10.1/test", title: ["Duplicate"] },
          ],
        },
      });
    return new Response("", { status: 429 });
  });
  assert.deepEqual(hosts.sort(), [
    "api.crossref.org",
    "en.wikipedia.org",
    "www.ebi.ac.uk",
  ]);
  assert.equal(results.length, 2);
  assert.equal(results[0].note, "Heat & shade");
  assert.equal(results[1].url, "https://doi.org/10.1/test");
  assert.equal(warnings.length, 1);
});
test("complete provider outage returns an actionable error", async () => {
  await assert.rejects(
    research("public parks", async () => {
      throw Error("offline");
    }),
    { status: 503 },
  );
});
test("the research API reports a provider outage without leaking upstream errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("private provider diagnostics");
  });
  await request(app)
    .post("/api/claims/research")
    .send({ query: "public parks" })
    .expect(503, {
      message:
        "Research services unavailable. Check your connection and try again.",
    });
});
test("validation blocks malformed inputs before search, model or parser execution", async () => {
  const client = request(app);
  await client.post("/api/claims/research").send({ query: " " }).expect(400);
  await client
    .post("/api/claims/analyze")
    .send({ statement: "A", passages: ["x".repeat(1001)] })
    .expect(400);
  await client
    .post("/api/documents/word")
    .type("application/msword")
    .send(Buffer.from("invalid"))
    .expect(400);
});
test("uncertain and neutral model outputs are never marked as support", () => {
  const labels = ["ENTAILMENT", "NEUTRAL", "CONTRADICTION"];
  assert.equal(classify([1, 0, 0], labels).stance, "Unclear");
  assert.equal(classify([0, 10, 0], labels).stance, "Unclear");
  assert.equal(classify([0, 0, 10], labels).stance, "Challenges");
  assert.equal(classify([10, 0, 0], labels).stance, "Supports");
});
test("check uses linked text once and retains conflicting results in the citation report", () => {
  const point = { excerpt: "The door was closed.", sourceIds: ["s1"] };
  const source = {
    _id: "s1",
    title: "Log",
    url: "https://example.org/log",
    note: "The door was open.",
  };
  const items = material({
    sources: [source],
    points: [point, point, { excerpt: "unlinked", sourceIds: [] }],
  });
  assert.equal(items.length, 2);
  const checked = items.map((s, i) => ({
    ...s,
    analysis: { stance: i ? "Challenges" : "Supports" },
  }));
  assert.equal(summarize(checked).title, "Conflicting passages");
  const report = findings("The door was closed.", checked);
  assert.ok(
    report.includes(source.url) &&
      report.includes(source.note) &&
      report.includes(point.excerpt),
  );
});
