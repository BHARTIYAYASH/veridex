import { parentPort, workerData } from "node:worker_threads";
import WordExtractor from "word-extractor";
const document = await new WordExtractor().extract(Buffer.from(workerData));
const text = document.getBody();
parentPort.postMessage(text.length <= 1000000 ? text : null);
