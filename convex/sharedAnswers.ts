import { v } from "convex/values";

import { internalMutation, query } from "./_generated/server";
import { sharedAnswerSnapshotFields } from "./lib/sharedAnswerValidators";

const sharedAnswer = v.object({
  shareId: v.string(),
  ...sharedAnswerSnapshotFields,
  createdAt: v.number(),
});

/**
 * Saves a shared answer snapshot. The web server validates and signs the
 * snapshot first; this only stores it. Sharing the same snapshot again returns
 * the link it already has.
 */
export const create = internalMutation({
  args: {
    shareId: v.string(),
    contentHash: v.string(),
    ...sharedAnswerSnapshotFields,
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const existingContent = await ctx.db
      .query("sharedAnswers")
      .withIndex("by_content_hash", (q) => q.eq("contentHash", args.contentHash))
      .first();

    if (existingContent) {
      return existingContent.shareId;
    }

    const existingId = await ctx.db
      .query("sharedAnswers")
      .withIndex("by_share_id", (q) => q.eq("shareId", args.shareId))
      .first();

    if (existingId) {
      throw new Error("Share id already in use.");
    }

    await ctx.db.insert("sharedAnswers", { ...args, createdAt: Date.now() });
    return args.shareId;
  },
});

/** Shared answers are public: anyone with the link can read the snapshot. */
export const get = query({
  args: { shareId: v.string() },
  returns: v.union(sharedAnswer, v.null()),
  handler: async (ctx, args) => {
    const answer = await ctx.db
      .query("sharedAnswers")
      .withIndex("by_share_id", (q) => q.eq("shareId", args.shareId))
      .first();

    if (!answer) {
      return null;
    }

    return {
      shareId: answer.shareId,
      question: answer.question,
      language: answer.language,
      answerText: answer.answerText,
      citations: answer.citations,
      records: answer.records,
      createdAt: answer.createdAt,
    };
  },
});
