import { analyze } from "./inference.js";
import assert from "node:assert/strict";
const output = await analyze("The door was closed.", [
  "The door was shut.",
  "The door was open.",
  "Paris is in France.",
]);
console.log(output);
assert.equal(output.results[0].stance, "Supports");
assert.equal(output.results[1].stance, "Challenges");
