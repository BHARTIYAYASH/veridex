import { Worker } from "node:worker_threads";
import { check } from "./validation.js";
export function readWord(bytes) {
  check(
    Buffer.isBuffer(bytes) &&
      bytes.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1",
    "Use a binary Word file or save the document as DOCX.",
  );
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./word-worker.js", import.meta.url), {
      workerData: bytes,
      resourceLimits: { maxOldGenerationSizeMb: 96 },
    });
    const timeout = setTimeout(() => worker.terminate(), 10000);
    const fail = () =>
      reject(
        Object.assign(
          Error("Could not read this Word file. Save as DOCX and try again."),
          { status: 422 },
        ),
      );
    worker.once("message", (text) => (text ? resolve(text) : fail()));
    worker.once("error", fail);
    worker.once("exit", () => {
      clearTimeout(timeout);
      fail();
    });
  });
}
