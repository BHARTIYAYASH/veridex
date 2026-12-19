import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
export async function connect(test = false) {
  let local;
  let uri = test ? undefined : process.env.MONGODB_URI;
  if (!uri) {
    const dbPath = resolve(".data");
    if (!test) await mkdir(dbPath, { recursive: true });
    local = await MongoMemoryServer.create({
      binary: { downloadDir: resolve(".cache", "verified"), version: "7.0.30" },
      instance: {
        launchTimeout: 90000,
        storageEngine: "wiredTiger",
        ...(!test && { dbPath }),
      },
    });
    uri = local.getUri("veridex");
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return async () => {
    await mongoose.disconnect();
    await local?.stop();
  };
}
