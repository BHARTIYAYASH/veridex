import express from "express";
import { readWord } from "./legacy.js";
import { research } from "./research.js";
import { analyze } from "./inference.js";
import mongoose from "mongoose";
import { examples } from "../src/catalog.js";
import { Claim, copyExample } from "./claim.js";
import { points } from "./points.js";
import { ApiError, check, read } from "./validation.js";
export { Claim };
export const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "Content-Security-Policy":
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.get("host") || "")) {
    return res.status(403).json({ message: "Local connections only." });
  }
  const origin = req.get("origin");
  if (origin && origin !== "http://" + req.get("host")) {
    return res
      .status(403)
      .json({ message: "Cross-origin requests are disabled." });
  }
  next();
});
app.post(
  "/api/documents/word",
  express.raw({ type: "application/msword", limit: "10mb" }),
  async (req, res) => res.json({ text: await readWord(req.body) }),
);
app.post(
  "/api/claims/rank",
  express.json({ limit: "128kb" }),
  async (req, res) =>
    res.json(await analyze(req.body?.statement, req.body?.passages, true)),
);
app.post(
  "/api/claims/analyze",
  express.json({ limit: "128kb" }),
  async (req, res) =>
    res.json(await analyze(req.body?.statement, req.body?.passages)),
);
app.post("/api/claims/:id/points", express.json({ limit: "128kb" }));
app.use(express.json({ limit: "16kb" }));
app.post("/api/claims/research", async (req, res) =>
  res.json(await research(req.body?.query)),
);
app.get("/api/claims", async (req, res) =>
  res.json(await Claim.find().sort({ updatedAt: -1 })),
);
app.post("/api/claims", async (req, res) =>
  res.status(201).json(await Claim.create({ title: read(req.body, "title") })),
);
app.post("/api/claims/examples/:key", async (req, res) => {
  const example = examples.find((item) => item._id === req.params.key);
  check(example, "Example not found.", 404);
  res.status(201).json(await copyExample(example));
});
app.use("/api/claims/:id", async (req, res, next) => {
  check(mongoose.isObjectIdOrHexString(req.params.id), "Invalid claim ID.");
  req.claim = await Claim.findById(req.params.id);
  check(req.claim, "Claim not found.", 404);
  next();
});
app.use("/api/claims/:id/points", points);
app.patch("/api/claims/:id", async (req, res) => {
  const c = req.claim;
  const keys = Object.keys(req.body ?? {});
  check(
    keys.length === 1 &&
      ["title", "conclusion"].includes(keys[0]) &&
      typeof req.body[keys[0]] === "string",
    "Send exactly one string field: title or conclusion.",
  );
  if (keys[0] === "title") {
    const title = read(req.body, "title");
    if (title !== c.title) c.changeReview("Claim edited");
    c.title = title;
  } else {
    const conclusion = read(req.body, "conclusion", true);
    check(!conclusion || c.sources.length, "Add evidence before reviewing.");
    c.changeReview(
      conclusion ? "Review updated" : "Review reopened",
      conclusion,
    );
  }
  res.json(await c.save());
});
app.delete("/api/claims/:id", async (req, res) => {
  await req.claim.deleteOne();
  res.sendStatus(204);
});
function sourceFields(claim, body, editing) {
  const raw = read(body, "url");
  check(
    /^https?:\/\//i.test(raw) && URL.canParse(raw),
    "Enter an HTTP or HTTPS URL.",
  );
  const u = new URL(raw);
  check(!u.username && !u.password, "Remove credentials from URL.");
  u.hash = "";
  check(
    !claim.sources.some((s) => s !== editing && s.url === u.href),
    "Source already added.",
    409,
  );
  return {
    title: read(body, "title"),
    kind: read(body, "kind"),
    note: read(body, "note", true),
    url: u.href,
  };
}
app.put("/api/claims/:id/sources/:sid", async (req, res) => {
  const c = req.claim;
  const item = c.sources.id(req.params.sid);
  check(item, "Source not found.", 404);
  const fields = sourceFields(c, req.body, item);
  if (Object.entries(fields).some(([key, value]) => item[key] !== value)) {
    item.set(fields);
    c.changeReview("Source corrected");
  }
  res.json(await c.save());
});
app.post("/api/claims/:id/sources", async (req, res) => {
  const c = req.claim;
  c.sources.push(sourceFields(c, req.body));
  c.changeReview("Source added");
  res.status(201).json(await c.save());
});
app.delete("/api/claims/:id/sources/:sid", async (req, res) => {
  const c = req.claim;
  const item = c.sources.id(req.params.sid);
  check(item, "Source not found.", 404);
  for (const point of c.points) {
    if (point.sourceIds.includes(item._id)) point.sourceIds.pull(item._id);
  }
  item.deleteOne();
  c.changeReview("Source removed");
  res.json(await c.save());
});
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Unknown API route." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ApiError)
    return res.status(err.status).json({ message: err.message });
  if (err.name === "ValidationError")
    return res
      .status(400)
      .json({ message: "Check field lengths and evidence type." });
  if (err.name === "VersionError")
    return res
      .status(409)
      .json({ message: "Claim changed. Refresh and retry." });
  if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500)
    return res
      .status(err.status)
      .json({ message: "Invalid or oversized request." });
  console.error(err.name);
  res.status(500).json({ message: "An unexpected server error occurred." });
});
