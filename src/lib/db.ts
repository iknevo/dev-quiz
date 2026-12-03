import "server-only";

import { type Db, MongoClient } from "mongodb";

import { env } from "@/lib/env";

const globalForMongo = globalThis as unknown as {
  mongoClient?: MongoClient;
};

/**
 * One MongoClient per server instance. On Vercel, a warm function reuses it;
 * in dev, caching on globalThis survives HMR reloads. Better Auth's adapter
 * shares this same client.
 */
export const mongoClient: MongoClient =
  globalForMongo.mongoClient ??
  // Fallback only matters when env validation is skipped (CI builds);
  // MongoClient doesn't connect until the first operation.
  new MongoClient(env.MONGODB_URI ?? "mongodb://127.0.0.1:27017", {
    appName: "dev-quiz",
    maxPoolSize: 10,
  });

if (env.NODE_ENV !== "production") globalForMongo.mongoClient = mongoClient;

export const db: Db = mongoClient.db(env.MONGODB_DB);
