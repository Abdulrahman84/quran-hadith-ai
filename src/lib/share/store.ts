import { ConvexHttpClient } from "convex/browser";

import { getAnalyticsSiteUrl } from "@/lib/analytics/record-activity-run";

import { api } from "../../../convex/_generated/api";
import { sharedAnswerContentHash } from "./signing";
import { createShareId, isShareId, type SharedAnswerSnapshot } from "./snapshot";

export type StoredSharedAnswer = SharedAnswerSnapshot & { shareId: string; createdAt: number };

export class SharedAnswerStoreError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SharedAnswerStoreError";
  }
}

/** Saves a validated snapshot and returns its share id (an existing one when the same snapshot was shared before). */
export async function saveSharedAnswer(snapshot: SharedAnswerSnapshot): Promise<string> {
  const ingestSecret = process.env.DASHBOARD_INGEST_SECRET;
  const convexSiteUrl = getAnalyticsSiteUrl();

  if (!convexSiteUrl || !ingestSecret) {
    throw new SharedAnswerStoreError("Shared answers are not configured.");
  }

  const response = await fetch(`${convexSiteUrl}/shared-answers/create`, {
    method: "POST",
    headers: { Authorization: `Bearer ${ingestSecret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ shareId: createShareId(), contentHash: sharedAnswerContentHash(snapshot), ...snapshot }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new SharedAnswerStoreError(`Saving the shared answer failed with ${response.status}.`);
  }

  const body = (await response.json()) as { shareId?: unknown };
  if (typeof body.shareId !== "string" || !isShareId(body.shareId)) {
    throw new SharedAnswerStoreError("Saving the shared answer returned no share id.");
  }

  return body.shareId;
}

export async function getSharedAnswer(shareId: string): Promise<StoredSharedAnswer | null> {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

  if (!isShareId(shareId) || !convexUrl) {
    return null;
  }

  return await new ConvexHttpClient(convexUrl).query(api.sharedAnswers.get, { shareId });
}
