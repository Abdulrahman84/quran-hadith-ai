import { getClientIp } from "@/lib/server/client-ip";
import { consumeClientQuota, createRateLimitState, readRateLimitConfig } from "@/lib/server/rate-limit";
import { verifySharedAnswer } from "@/lib/share/signing";
import { parseSharedAnswerSnapshot, sharedAnswerUrl, siteLanguageOf } from "@/lib/share/snapshot";
import { saveSharedAnswer } from "@/lib/share/store";

export const runtime = "nodejs";

// Sharing has its own small budget, so it never uses up a visitor's searches.
const shareQuotaState = createRateLimitState();

function shareQuotaConfig() {
  return { ...readRateLimitConfig(), perMinute: 6, perDay: 60, globalDailyCap: null };
}

function errorResponse(code: string, message: string, status: number, headers?: HeadersInit) {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * Saves the answer a visitor chose to share and returns its public link.
 * Body: the snapshot fields plus the `token` the search route signed them with.
 */
export async function POST(request: Request) {
  const quota = consumeClientQuota(getClientIp(request), { config: shareQuotaConfig(), state: shareQuotaState });

  if (!quota.allowed) {
    return errorResponse("rate_limited", "Too many shares. Try again shortly.", 429, {
      "Retry-After": String(quota.retryAfterSeconds),
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("invalid_json", "Request body must be valid JSON.", 400);
  }

  const snapshot = parseSharedAnswerSnapshot(body);
  if (!snapshot) {
    return errorResponse("invalid_snapshot", "This answer cannot be shared.", 400);
  }

  const token = body && typeof body === "object" ? (body as { token?: unknown }).token : undefined;
  if (!verifySharedAnswer(snapshot, token)) {
    return errorResponse("invalid_token", "Only answers returned by Sanad can be shared.", 403);
  }

  try {
    const id = await saveSharedAnswer(snapshot);
    return Response.json({ id, url: sharedAnswerUrl(id, siteLanguageOf(snapshot)) }, { status: 201 });
  } catch (error) {
    console.error("[share] Saving a shared answer failed.", error);
    return errorResponse("share_failed", "The share link could not be created.", 502);
  }
}
