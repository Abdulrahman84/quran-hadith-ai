import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import type { RetrievalLanguage, RetrievalResponse, ShareableAnswer } from "@/lib/retrieval/types";

import { snapshotFromRetrieval, type SharedAnswerSnapshot } from "./snapshot";

// The search route signs each checked answer it returns, and /api/share only
// saves snapshots that carry a valid signature. Without it anyone could post
// made-up "answers" and get a page for them on the public site.
const tokenPurpose = "sanad-shared-answer-v1";

function signingKey(secret: string | undefined) {
  return secret ? createHmac("sha256", secret).update(tokenPurpose).digest() : null;
}

function canonicalJson(snapshot: SharedAnswerSnapshot) {
  return JSON.stringify(snapshot);
}

export function signSharedAnswer(snapshot: SharedAnswerSnapshot, secret = process.env.DASHBOARD_INGEST_SECRET) {
  const key = signingKey(secret);
  return key ? createHmac("sha256", key).update(canonicalJson(snapshot)).digest("base64url") : null;
}

export function verifySharedAnswer(
  snapshot: SharedAnswerSnapshot,
  token: unknown,
  secret = process.env.DASHBOARD_INGEST_SECRET,
) {
  const expected = signSharedAnswer(snapshot, secret);
  if (!expected || typeof token !== "string") return false;

  const expectedBytes = Buffer.from(expected);
  const tokenBytes = Buffer.from(token);
  return expectedBytes.length === tokenBytes.length && timingSafeEqual(expectedBytes, tokenBytes);
}

/** Identical snapshots share one link, so sharing the same answer twice stores it once. */
export function sharedAnswerContentHash(snapshot: SharedAnswerSnapshot) {
  return createHash("sha256").update(canonicalJson(snapshot)).digest("hex");
}

/** The share details the search route attaches to a checked answer, or undefined when it cannot be shared. */
export function shareableAnswer(response: RetrievalResponse, language: RetrievalLanguage): ShareableAnswer | undefined {
  const snapshot = snapshotFromRetrieval(response, language);
  const token = snapshot ? signSharedAnswer(snapshot) : null;

  return token ? { language, token } : undefined;
}
