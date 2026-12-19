import express from "express";
import mongoose from "mongoose";
import { examples } from "../src/catalog.js";
const { Schema } = mongoose;
const field = (maxlength) => ({
  type: String,
  required: true,
  trim: true,
  maxlength,
});
const evidence = new Schema({
  title: field(140),
  url: field(1500),
  kind: { ...field(20), enum: ["Supports", "Challenges", "Context"] },
  note: { type: String, maxlength: 600, trim: true },
});
const schema = new Schema(
  {
    title: field(180),
    conclusion: { type: String, default: "", trim: true, maxlength: 1000 },
    sources: [evidence],
  },
  { timestamps: true, optimisticConcurrency: true },
);
export const Claim = mongoose.model("Claim", schema);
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
app.use(express.json({ limit: "16kb" }));
function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function read(body, key, optional = false) {
  const value = body?.[key] ?? "";
  check(
    typeof value === "string" && (optional || value.trim()),
    "Enter a valid " + key + ".",
  );
  return value.trim();
}
app.get("/api/claims", async (req, res) =>
  res.json(await Claim.find().sort({ updatedAt: -1 })),
);
app.post("/api/claims", async (req, res) =>
  res.status(201).json(await Claim.create({ title: read(req.body, "title") })),
);
app.post("/api/claims/examples/:key", async (req, res) => {
  const example = examples.find((item) => item._id === req.params.key);
  check(example, "Example not found.", 404);
  const claim = await Claim.create({
    title: example.title,
    conclusion: example.conclusion,
    sources: example.sources.map(({ title, url, kind, note }) => ({
      title,
      url,
      kind,
      note,
    })),
  });
  res.status(201).json(claim);
});
app.use("/api/claims/:id", async (req, res, next) => {
  check(mongoose.isObjectIdOrHexString(req.params.id), "Invalid claim ID.");
  req.claim = await Claim.findById(req.params.id);
  check(req.claim, "Claim not found.", 404);
  next();
});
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
    c.title = read(req.body, "title");
    c.conclusion = "";
  } else {
    c.conclusion = read(req.body, "conclusion", true);
    check(!c.conclusion || c.sources.length, "Add evidence before reviewing.");
  }
  res.json(await c.save());
});
app.delete("/api/claims/:id", async (req, res) => {
  await req.claim.deleteOne();
  res.sendStatus(204);
});
app.post("/api/claims/:id/sources", async (req, res) => {
  const c = req.claim;
  const raw = read(req.body, "url");
  check(
    /^https?:\/\//i.test(raw) && URL.canParse(raw),
    "Enter an HTTP or HTTPS URL.",
  );
  const u = new URL(raw);
  check(!u.username && !u.password, "Remove credentials from URL.");
  u.hash = "";
  check(!c.sources.some((s) => s.url === u.href), "Source already added.", 409);
  c.sources.push({
    title: read(req.body, "title"),
    kind: read(req.body, "kind"),
    note: read(req.body, "note", true),
    url: u.href,
  });
  c.conclusion = "";
  res.status(201).json(await c.save());
});
app.delete("/api/claims/:id/sources/:sid", async (req, res) => {
  const c = req.claim;
  const item = c.sources.id(req.params.sid);
  check(item, "Source not found.", 404);
  item.deleteOne();
  c.conclusion = "";
  res.json(await c.save());
});
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Unknown API route." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.name === "ValidationError")
    return res
      .status(400)
      .json({ message: "Check field lengths and evidence type." });
  if (err.name === "VersionError")
    return res
      .status(409)
      .json({ message: "Claim changed. Refresh and retry." });
  if (err.status < 500)
    return res.status(err.status).json({
      message: err.type ? "Invalid or oversized request." : err.message,
    });
  console.error(err.name);
  res.status(500).json({ message: "Database operation failed." });
});
