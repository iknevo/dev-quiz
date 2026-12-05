/**
 * Runs once in Vitest's main process, before any test file. Integration test
 * files each start their own in-memory replica set in parallel workers, and on
 * a fresh machine (CI) they would all download the MongoDB binary at once and
 * trip over mongodb-memory-server's download lock ("Cannot unlock file …").
 * Fetching it here first means the workers only ever find it cached. (Bun
 * doesn't run the package's postinstall download, which would otherwise do this.)
 */
import { MongoBinary } from "mongodb-memory-server";

export default async function setup() {
  await MongoBinary.getPath();
}
