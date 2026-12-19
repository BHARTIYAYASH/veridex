import { Router } from "express";
import mongoose from "mongoose";
import { pointKinds } from "../shared/argument.js";
import { check, read } from "./validation.js";

function hasChild(claim, point, kind) {
  return claim.points.some(
    (other) =>
      other.parentId?.equals(point._id) && (!kind || other.kind === kind),
  );
}

function readPoint(claim, input, current) {
  check(
    input && typeof input === "object" && !Array.isArray(input),
    "Invalid point.",
  );
  check(
    current || !Object.hasOwn(input, "_id"),
    "Point IDs are assigned when saved.",
  );
  const { kind, parentId = null, sourceIds = [], excerpt = "" } = input;
  check(pointKinds.includes(kind), "Choose a valid point type.");
  const text = read(input, "text");
  check(text.length <= 500, "Limit the point to 500 characters.");
  check(
    typeof excerpt === "string" && excerpt.trim().length <= 1000,
    "Enter an excerpt of up to 1,000 characters.",
  );
  check(
    Array.isArray(sourceIds) &&
      sourceIds.every(
        (id) => mongoose.isObjectIdOrHexString(id) && claim.sources.id(id),
      ),
    "Cite only sources from this claim.",
  );
  check(
    new Set(sourceIds.map((id) => id.toLowerCase())).size === sourceIds.length,
    "Cite each source only once.",
  );

  const parent =
    mongoose.isObjectIdOrHexString(parentId) && claim.points.id(parentId);
  check(parentId === null || parent, "Choose a parent point from this claim.");
  if (current) {
    for (
      let ancestor = parent;
      ancestor;
      ancestor = claim.points.id(ancestor.parentId)
    ) {
      check(
        !ancestor._id.equals(current._id),
        "A point cannot reply to itself or its descendants.",
        409,
      );
    }
    check(
      kind === "Counterclaim" || !hasChild(claim, current, "Rebuttal"),
      "Move the rebuttals before changing this counterclaim.",
    );
  }
  check(
    kind !== "Rebuttal" || parent?.kind === "Counterclaim",
    "A rebuttal must respond directly to a counterclaim.",
  );
  return { kind, text, parentId, sourceIds, excerpt: excerpt.trim() };
}

export const points = Router();

points.post("/", async (req, res) => {
  const { claim } = req;
  const batch = req.body?.points;
  check(
    Array.isArray(batch) && batch.length >= 1 && batch.length <= 12,
    "Add 1 to 12 points at a time.",
  );
  const additions = batch.map((item) => readPoint(claim, item));
  claim.points.push(...additions);
  claim.changeReview(additions.length === 1 ? "Point added" : "Points added");
  res.status(201).json(await claim.save());
});

points.param("pid", (req, res, next, id) => {
  check(mongoose.isObjectIdOrHexString(id), "Invalid point ID.");
  req.point = req.claim.points.id(id);
  check(req.point, "Point not found.", 404);
  next();
});

points.put("/:pid", async (req, res) => {
  const { claim, point } = req;
  point.set(readPoint(claim, req.body, point));
  if (point.isModified()) claim.changeReview("Point edited");
  res.json(await claim.save());
});

points.delete("/:pid", async (req, res) => {
  const { claim, point } = req;
  check(
    !hasChild(claim, point),
    "Move or delete replies before removing this point.",
    409,
  );
  point.deleteOne();
  claim.changeReview("Point removed");
  res.json(await claim.save());
});
