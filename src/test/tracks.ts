import type { Db } from "mongodb";

import { migrateTracks } from "@/features/core/utils/migrate-tracks";

/**
 * The default "Web development" track's id (created if missing), for fixtures
 * that create categories: every category needs a track.
 */
export async function defaultTrackId(db: Db) {
  return (await migrateTracks(db)).trackId.toHexString();
}
