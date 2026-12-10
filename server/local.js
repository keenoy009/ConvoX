import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server-core";

const directory = process.env.CONVOX_DATA_DIR || fileURLToPath(new URL("./.local/", import.meta.url));
const dbPath = path.join(directory, "mongo");
await mkdir(dbPath, { recursive: true });
const secretPath = path.join(directory, "session.key");
try {
    await writeFile(secretPath, randomBytes(48).toString("hex"), { flag: "wx", mode: 0o600 });
} catch (error) {
    if (error.code !== "EEXIST") throw error;
}
process.env.JWT_SECRET = (await readFile(secretPath, "utf8")).trim();
process.env.CONVOX_LOCAL = "1";
process.env.HOST = "127.0.0.1";
console.log("Starting local MongoDB. The first run downloads the database binary.");
const mongo = await MongoMemoryServer.create({ instance: { dbPath, dbName: "convox", ip: "127.0.0.1" } });
process.env.MONGODB_URI = mongo.getUri("convox");
try {
    const { default: app } = await import("./server.js");
    app.get("httpServer").once("close", () => mongo.stop({ doCleanup: false }));
} catch (error) {
    await mongo.stop({ doCleanup: false });
    throw error;
}
