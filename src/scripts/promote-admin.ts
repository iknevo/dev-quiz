/**
 * Give a user the admin role (or take it away).
 *
 *   bun run admin:promote you@example.com
 *   bun run admin:promote you@example.com --demote
 *
 * The user must have signed up first. This connects to Mongo directly, not
 * through Better Auth: the first admin can't exist yet to call the admin API.
 */
import { MongoClient } from "mongodb";

const [email, flag] = process.argv.slice(2);
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "dev-quiz";

if (!email || (flag && flag !== "--demote")) {
  console.error("Usage: bun run admin:promote <email> [--demote]");
  process.exit(1);
}
if (!uri) {
  console.error("MONGODB_URI is not set (the script reads .env.local).");
  process.exit(1);
}

const role = flag === "--demote" ? "user" : "admin";
const client = new MongoClient(uri);

try {
  const users = client.db(dbName).collection("user");
  const result = await users.updateOne(
    { email: email.trim().toLowerCase() },
    { $set: { role, updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    console.error(`No user with email ${email}. Sign up first, then run this again.`);
    process.exitCode = 1;
  } else {
    console.info(`${email} is now ${role === "admin" ? "an admin" : "a regular user"}.`);
    console.info("They may need to sign out and back in for it to take effect.");
  }
} finally {
  await client.close();
}
