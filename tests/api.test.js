import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app, Claim } from "../server/app.js";
import { connect } from "../server/db.js";
import { examples } from "../src/catalog.js";

const api = request(app);
const root = "/api/claims";
const source = {
  title: "Study",
  url: "https://example.org/report#section",
  kind: "Supports",
  note: "Study notes",
};
let close, path;

before(async () => {
  close = await connect(true);
});
after(async () => {
  await close?.();
});
beforeEach(async () => {
  await Claim.deleteMany({});
  const { body } = await api
    .post(root)
    .send({ title: "  First claim  " })
    .expect(201);
  assert.equal(body.title, "First claim");
  path = root + "/" + body._id;
});

test("saving examples copies only catalog content and assigns database IDs", async () => {
  const prefix = root + "/examples/";
  await api.post(prefix + "unknown").expect(404);
  assert.equal(await Claim.countDocuments(), 1);
  for (const example of examples) {
    const { body } = await api
      .post(prefix + example._id)
      .send({ title: "Override", sources: [source], conclusion: "Override" })
      .expect(201);
    assert.match(body._id, /^[0-9a-f]{24}$/);
    assert.equal(body.title, example.title);
    assert.equal(body.conclusion, example.conclusion);
    assert.equal(body.sources.length, example.sources.length);
    for (const [index, saved] of body.sources.entries()) {
      const { title, url, kind, note } = example.sources[index];
      const { _id, ...fields } = saved;
      assert.match(_id, /^[0-9a-f]{24}$/);
      assert.deepEqual(fields, { title, url, kind, note });
    }
    assert.ok(await Claim.exists({ _id: body._id }));
  }
});

test("edits persist and deleting a claim removes its embedded evidence", async () => {
  await api.patch(path).send({ title: "Updated" }).expect(200);
  await api
    .post(path + "/sources")
    .send(source)
    .expect(201);
  const { body } = await api.get(root).expect(200);
  assert.equal(body[0].title, "Updated");
  assert.equal(body[0].sources[0].note, source.note);
  await api.delete(path).expect(204);
  assert.equal(await Claim.countDocuments(), 0);
  await api.delete(path).expect(404);
});

test("review needs evidence and changes to evidence reopen review", async () => {
  const review = { conclusion: "Limited support" };
  await api.patch(path).send(review).expect(400);
  await api
    .post(path + "/sources")
    .send(source)
    .expect(201);
  const reviewed = await api.patch(path).send(review).expect(200);
  assert.equal(reviewed.body.conclusion, review.conclusion);
  const { body } = await api
    .post(path + "/sources")
    .send({ ...source, url: "https://example.org/other", kind: "Challenges" })
    .expect(201);
  assert.equal(body.conclusion, "");
  await api.patch(path).send(review).expect(200);
  const remove = path + "/sources/" + body.sources[0]._id;
  const removed = await api.delete(remove).expect(200);
  assert.equal(removed.body.conclusion, "");
  assert.equal(removed.body.sources.length, 1);
  await api.delete(remove).expect(404);
});

test("canonical source URLs are unique per claim", async () => {
  const { body } = await api
    .post(path + "/sources")
    .send(source)
    .expect(201);
  assert.equal(body.sources[0].url, "https://example.org/report");
  await api
    .post(path + "/sources")
    .send({ ...source, url: "https://EXAMPLE.org/report#other" })
    .expect(409);
  const other = await api.post(root).send({ title: "Another" }).expect(201);
  await api
    .post(root + "/" + other.body._id + "/sources")
    .send(source)
    .expect(201);
});

test("invalid claims and sources do not alter stored data", async () => {
  for (const title of [" ", "a".repeat(181), 42]) {
    await api.post(root).send({ title }).expect(400);
  }
  await api
    .patch(root + "/invalid")
    .send({ title: "New" })
    .expect(400);
  for (const invalid of [
    { url: "file:///report" },
    { url: "bad" },
    { url: "https://user@example.org" },
    { kind: "Unknown" },
  ]) {
    const { body } = await api
      .post(path + "/sources")
      .send({ ...source, ...invalid })
      .expect(400);
    assert.ok(body.message);
  }
  assert.equal(await Claim.countDocuments(), 1);
  assert.equal((await Claim.findOne()).sources.length, 0);
});

test("local browser boundary and malformed requests", async () => {
  const list = await api.get("/api/claims").expect(200);
  assert.equal(list.headers["x-powered-by"], undefined);
  assert.match(
    list.headers["content-security-policy"],
    /frame-ancestors 'none'/,
  );
  await api.get("/api/claims").set("Host", "external.invalid").expect(403);
  await api
    .post("/api/claims")
    .set("Origin", "https://external.invalid")
    .send({ title: "Rejected" })
    .expect(403);
  await api.post("/api/claims").type("json").send("{").expect(400);
  await api
    .post("/api/claims")
    .send({ title: "x".repeat(17000) })
    .expect(413);
  await api
    .post("/api/claims")
    .send({ title: { $ne: null } })
    .expect(400);
  assert.deepEqual((await api.get("/api/claims")).body, list.body);
});

const point = {
  kind: "Support",
  text: "Observed cooling",
  parentId: null,
  sourceIds: [],
};
const addPoints = (...points) => api.post(path + "/points").send({ points });
const review = (conclusion) => api.patch(path).send({ conclusion }).expect(200);
const cite = async () =>
  (
    await api
      .post(path + "/sources")
      .send(source)
      .expect(201)
  ).body.sources[0]._id;

test("a malformed point rejects the whole batch without reopening review", async () => {
  const id = await cite();
  await review("Keep");
  const before = await api.get(root).expect(200);
  await addPoints().expect(400);
  await addPoints(...Array(13).fill(point)).expect(400);
  for (const invalid of [
    { text: " " },
    { text: "x".repeat(501) },
    { excerpt: "x".repeat(1001) },
    { kind: "Rebuttal" },
    { kind: "Unknown" },
    { parentId: id },
    { sourceIds: [id, id] },
    { sourceIds: [before.body[0]._id] },
  ]) {
    await addPoints(point, { ...point, ...invalid }).expect(400);
  }
  assert.deepEqual((await api.get(root)).body, before.body);
  const batch = Array.from({ length: 12 }, (_, i) => ({
    ...point,
    text: "Observation " + i,
  }));
  assert.equal((await addPoints(...batch).expect(201)).body.points.length, 12);
});

test("replies prevent cycles, orphaned children and invalid rebuttals", async () => {
  const counter = { ...point, kind: "Counterclaim" };
  const parent = (await addPoints(counter).expect(201)).body.points[0]._id;
  const rebuttal = { ...point, kind: "Rebuttal", parentId: parent };
  const child = (await addPoints(rebuttal).expect(201)).body.points.find(
    (p) => p.parentId === parent,
  )._id;
  const url = path + "/points/" + parent;
  await api.delete(url).expect(409);
  await api.put(url).send(point).expect(400);
  await api
    .put(url)
    .send({ ...counter, parentId: child })
    .expect(409);
  await api
    .put(url)
    .send({ ...counter, parentId: parent })
    .expect(409);
  await addPoints({ ...rebuttal, parentId: child }).expect(400);
  const removed = await api.delete(path + "/points/" + child).expect(200);
  assert.deepEqual(
    removed.body.points.map((p) => p._id),
    [parent],
  );
  await api.delete(url).expect(200);
  await api.delete(url).expect(404);
  await api.put(url).send(point).expect(404);
});

test("changes preserve reviewed conclusions and source deletion detaches citations", async () => {
  const id = await cite();
  const cited = { ...point, sourceIds: [id], excerpt: "Cooling was observed." };
  await review("Original");
  const created = await addPoints(cited).expect(201);
  assert.equal(created.body.conclusion, "");
  const url = path + "/points/" + created.body.points[0]._id;
  await review("Added");
  const edited = await api
    .put(url)
    .send({ ...cited, kind: "Fallacy" })
    .expect(200);
  assert.equal(edited.body.points[0].kind, "Fallacy");
  assert.equal(edited.body.conclusion, "");
  await review("Edited");
  const detached = await api.delete(path + "/sources/" + id).expect(200);
  assert.deepEqual(detached.body.points[0].sourceIds, []);
  assert.equal(detached.body.conclusion, "");
  await cite();
  await review("Detached");
  const deleted = await api.delete(url).expect(200);
  assert.equal(deleted.body.conclusion, "");
  assert.deepEqual(deleted.body.history.map((h) => h.conclusion).sort(), [
    "Added",
    "Detached",
    "Edited",
    "Original",
  ]);
});

test("history retains the last twenty prior reviews across replacement, reopening and rename", async () => {
  await cite();
  for (let i = 0; i <= 20; i++) await review(String(i));
  await review("");
  await review("Final");
  const unchanged = await api
    .patch(path)
    .send({ title: "First claim" })
    .expect(200);
  assert.equal(unchanged.body.conclusion, "Final");
  const { body } = await api.patch(path).send({ title: "Renamed" }).expect(200);
  assert.equal(body.conclusion, "");
  const expected = Array.from({ length: 19 }, (_, i) => String(i + 2));
  assert.deepEqual(
    body.history.map((h) => h.conclusion).sort(),
    [...expected, "Final"].sort(),
  );
  for (const entry of body.history) {
    assert.equal(entry.title, "First claim");
    assert.match(entry._id, /^[a-f0-9]{24}$/);
    assert.ok(entry.reason);
    assert.ok(Number.isFinite(Date.parse(entry.at)));
  }
});

test("copied example points reference the copy's own parents and sources", async () => {
  const example = examples.find((e) => e.points?.some((p) => p.parentId));
  assert.ok(example);
  const { body } = await api
    .post(root + "/examples/" + example._id)
    .expect(201);
  assert.equal(body.points.length, example.points.length);
  const ids = new Map(
    example.points.map((p, i) => [p._id, body.points[i]._id]),
  );
  const sources = new Map(
    example.sources.map((s, i) => [s._id, body.sources[i]._id]),
  );
  for (const [i, p] of example.points.entries()) {
    const saved = body.points[i];
    assert.match(saved._id, /^[a-f0-9]{24}$/);
    assert.equal(saved.text, p.text);
    assert.equal(saved.parentId, p.parentId ? ids.get(p.parentId) : null);
    assert.deepEqual(
      saved.sourceIds,
      (p.sourceIds ?? []).map((id) => sources.get(id)),
    );
  }
});

test("correcting a source preserves citations, rejects duplicates and archives only meaningful changes", async () => {
  const id = await cite();
  await addPoints({ ...point, sourceIds: [id] }).expect(201);
  const other = { ...source, url: "https://example.org/other" };
  await api
    .post(path + "/sources")
    .send(other)
    .expect(201);
  await review("Initial review");
  const endpoint = path + "/sources/" + id;
  await api.put(endpoint).send(other).expect(409);
  await api
    .put(endpoint)
    .send({ ...source, url: "javascript:alert(1)" })
    .expect(400);
  const original = await api.put(endpoint).send(source).expect(200);
  assert.equal(original.body.conclusion, "Initial review");
  const corrected = await api
    .put(endpoint)
    .send({
      ...source,
      title: "Updated findings",
      url: "https://example.org/v2",
    })
    .expect(200);
  assert.equal(corrected.body.sources[0]._id, id);
  assert.deepEqual(corrected.body.points[0].sourceIds, [id]);
  assert.equal(corrected.body.history[0].conclusion, "Initial review");
  assert.equal(corrected.body.conclusion, "");
});
