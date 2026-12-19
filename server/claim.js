import mongoose from "mongoose";
import { pointKinds } from "../shared/argument.js";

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
const point = new Schema({
  kind: { ...field(20), enum: pointKinds },
  text: field(500),
  parentId: { type: Schema.Types.ObjectId, default: null },
  sourceIds: [Schema.Types.ObjectId],
  excerpt: { type: String, maxlength: 1000, trim: true, default: "" },
});
const review = new Schema({
  title: field(180),
  conclusion: field(1000),
  reason: field(80),
  at: { type: Date, default: Date.now },
});
const schema = new Schema(
  {
    title: field(180),
    conclusion: { type: String, default: "", trim: true, maxlength: 1000 },
    sources: [evidence],
    points: [point],
    history: [review],
  },
  { timestamps: true, optimisticConcurrency: true },
);

schema.methods.changeReview = function (reason, next = "") {
  if (this.conclusion === next) return;
  if (this.conclusion) {
    this.history = [
      { title: this.title, conclusion: this.conclusion, reason },
      ...this.history.slice(0, 19),
    ];
  }
  this.conclusion = next;
};

export const Claim = mongoose.model("Claim", schema);

export function copyExample({ title, conclusion, sources = [], points = [] }) {
  const claim = new Claim({
    title,
    conclusion,
    sources: sources.map(({ title, url, kind, note }) => ({
      title,
      url,
      kind,
      note,
    })),
    points: points.map(({ kind, text, excerpt }) => ({ kind, text, excerpt })),
  });
  // Allocate all document IDs first so a reply can precede its parent.
  const sourceIds = new Map(
    sources.map((s, i) => [s._id, claim.sources[i]._id]),
  );
  const pointIds = new Map(points.map((p, i) => [p._id, claim.points[i]._id]));
  points.forEach(({ parentId, sourceIds: citations = [] }, index) => {
    const item = claim.points[index];
    item.parentId = parentId == null ? null : pointIds.get(parentId);
    item.sourceIds = citations.map((id) => sourceIds.get(id));
  });
  return claim.save();
}
