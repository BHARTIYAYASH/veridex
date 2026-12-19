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
