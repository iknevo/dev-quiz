import "server-only";

import type { TrackValues } from "../types/category.schema";
import type { Track, TrackDoc, TrackWithCounts } from "../types/content.types";
import { TRPCError } from "@trpc/server";
import { MongoServerError } from "mongodb";

import { categoriesCollection, oid, tracksCollection } from "./collections";

export const toTrack = ({ _id, ...rest }: TrackDoc): Track => ({ id: _id.toHexString(), ...rest });

const isDuplicateKey = (error: unknown) =>
  error instanceof MongoServerError && error.code === 11000;

const slugTaken = () =>
  new TRPCError({ code: "CONFLICT", message: "Another track already uses that slug" });

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Track not found" });

/** All tracks in display order, with how many categories each holds. */
export async function listTracks(): Promise<TrackWithCounts[]> {
  const [docs, counts] = await Promise.all([
    tracksCollection().find().sort({ order: 1, name: 1 }).toArray(),
    categoriesCollection()
      .aggregate<{ _id: TrackDoc["_id"]; n: number }>([
        { $group: { _id: "$trackId", n: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  return docs.map((doc) => ({
    ...toTrack(doc),
    categoryCount: counts.find((c) => c._id?.equals(doc._id))?.n ?? 0,
  }));
}

/** Published tracks in display order: what a category (or a proposed one) can join. */
export async function listPublishedTracks(): Promise<Track[]> {
  const docs = await tracksCollection()
    .find({ isPublished: true })
    .sort({ order: 1, name: 1 })
    .toArray();

  return docs.map(toTrack);
}

export async function getPublishedTrackBySlug(slug: string) {
  return tracksCollection().findOne({ slug, isPublished: true });
}

/** Throws BAD_REQUEST unless the track exists (and, if asked, is published). */
export async function assertTrack(id: string, { published = false } = {}) {
  const exists = await tracksCollection().countDocuments(
    { _id: oid(id), ...(published ? { isPublished: true } : {}) },
    { limit: 1 }
  );

  if (!exists) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: published ? "Pick a published track" : "That track doesn't exist",
    });
  }
}

export async function createTrack(values: TrackValues) {
  const last = await tracksCollection().findOne({}, { sort: { order: -1 } });
  const now = new Date();

  try {
    const doc = { ...values, order: (last?.order ?? -1) + 1, createdAt: now, updatedAt: now };
    const { insertedId } = await tracksCollection().insertOne(doc as TrackDoc);

    return toTrack({ ...doc, _id: insertedId });
  } catch (error) {
    if (isDuplicateKey(error)) throw slugTaken();
    throw error;
  }
}

export async function updateTrack(id: string, values: TrackValues) {
  try {
    const doc = await tracksCollection().findOneAndUpdate(
      { _id: oid(id) },
      { $set: { ...values, updatedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!doc) throw notFound();

    return toTrack(doc);
  } catch (error) {
    if (isDuplicateKey(error)) throw slugTaken();
    throw error;
  }
}

export async function setTrackPublished(id: string, isPublished: boolean) {
  const { matchedCount } = await tracksCollection().updateOne(
    { _id: oid(id) },
    { $set: { isPublished, updatedAt: new Date() } }
  );

  if (matchedCount === 0) throw notFound();
}

/** Swap a track with its neighbour in display order. A no-op at either end. */
export async function moveTrack(id: string, direction: "up" | "down") {
  const all = await tracksCollection()
    .find({}, { projection: { _id: 1 } })
    .sort({ order: 1, name: 1 })
    .toArray();
  const index = all.findIndex((t) => t._id.equals(oid(id)));

  if (index === -1) throw notFound();

  const target = direction === "up" ? index - 1 : index + 1;

  if (target < 0 || target >= all.length) return;

  [all[index], all[target]] = [all[target], all[index]];

  await tracksCollection().bulkWrite(
    all.map((t, order) => ({ updateOne: { filter: { _id: t._id }, update: { $set: { order } } } }))
  );
}

/** Refused while the track still holds categories: move or delete them first. */
export async function deleteTrack(id: string) {
  const count = await categoriesCollection().countDocuments({ trackId: oid(id) }, { limit: 1 });

  if (count > 0) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "This track still has categories. Move them to another track first.",
    });
  }

  const { deletedCount } = await tracksCollection().deleteOne({ _id: oid(id) });

  if (deletedCount === 0) throw notFound();
}
