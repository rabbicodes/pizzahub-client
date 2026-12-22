import { MongoClient, type Db } from "mongodb";

// Next.js-side MongoClient singleton (Better Auth runtime). The Express
// server keeps its OWN separate client in its own process — the two must
// never share one in-memory client across deployments. Here the connected
// client promise is cached on globalThis (survives dev hot-reloads), reused
// for every request, reset only when that exact attempt fails, and NEVER
// closed per-request. This prevents application-caused
// MongoTopologyClosedError in the auth runtime.

type MongoCache = {
  client: MongoClient;
  db: Db;
  promise: Promise<{ client: MongoClient; db: Db }>;
};

declare global {
  var __pizzahubMongoCache: MongoCache | undefined;
}

export async function connectMongo(): Promise<{ client: MongoClient; db: Db }> {
  if (globalThis.__pizzahubMongoCache) {
    return globalThis.__pizzahubMongoCache.promise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  const dbName = process.env.MONGODB_DATABASE || "PizzaHub";

  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    maxConnecting: 5,
    maxIdleTimeMS: 60000,
    waitQueueTimeoutMS: 5000,
    serverSelectionTimeoutMS: 8000,
  });

  const promise = client
    .connect()
    .then((connectedClient) => {
      const db = connectedClient.db(dbName);
      const cache = globalThis.__pizzahubMongoCache;
      if (cache) {
        cache.db = db;
        cache.client = connectedClient;
      }
      return { client: connectedClient, db };
    })
    .catch((error) => {
      if (globalThis.__pizzahubMongoCache?.promise === promise) {
        globalThis.__pizzahubMongoCache = undefined;
      }
      throw error;
    });

  globalThis.__pizzahubMongoCache = {
    client,
    db: client.db(dbName),
    promise,
  };

  return promise;
}
