/**
 * Spending guards for the chatbot.
 *
 * 1. Per visitor: a small number of questions per 10 minutes, kept in
 *    memory. Vercel may run several copies of the site, each with its
 *    own count, so this only stops one visitor hammering it; it is
 *    not a hard total.
 * 2. Per month: a hard total kept in Sanity (one private document per
 *    month, `chatbot.usage.YYYY-MM`). Once the month's limit is used
 *    up, the assistant falls back to plain page search until the 1st.
 *    Set CHATBOT_MONTHLY_LIMIT in Vercel; default 5,000 questions.
 *
 * Also set a monthly spend limit in the Anthropic Console as a final
 * backstop (see CHATBOT_SETUP.md).
 */
import { getSanityServerClient, hasSanityWriteToken } from "../../../sanity/lib/server-client";
import { isSanityConfigured } from "../../../sanity/env";

const WINDOW_MS = 10 * 60 * 1000;
const PER_VISITOR = 15;
const visitors = new Map<string, number[]>();

/** True if this visitor may ask another question now. */
export function allowVisitor(key: string): boolean {
  const now = Date.now();
  const recent = (visitors.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_VISITOR) {
    visitors.set(key, recent);
    return false;
  }
  recent.push(now);
  visitors.set(key, recent);
  // Keep the map from growing without bound on a long-lived instance.
  if (visitors.size > 5000) {
    for (const [k, times] of visitors) {
      if (times.every((t) => now - t >= WINDOW_MS)) visitors.delete(k);
    }
  }
  return true;
}

export function monthlyLimit(): number {
  const n = Number(process.env.CHATBOT_MONTHLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 5000;
}

/**
 * Counts one question against this month's total. Returns false once
 * the month's limit is reached. Without Sanity it can't count, so it
 * lets the question through (the Anthropic spend limit still applies).
 */
export async function takeMonthlyQuota(): Promise<boolean> {
  if (!isSanityConfigured || !hasSanityWriteToken()) return true;
  const month = new Date().toISOString().slice(0, 7);
  const id = `chatbot.usage.${month}`;
  try {
    const client = getSanityServerClient();
    await client.createIfNotExists({ _id: id, _type: "chatbotUsage", month, count: 0 });
    const doc = await client.patch(id).inc({ count: 1 }).commit<{ count?: number }>();
    return (doc.count ?? 0) <= monthlyLimit();
  } catch (err) {
    // Don't take the assistant down over a counter hiccup.
    console.error("[chatbot] could not update usage counter", err);
    return true;
  }
}
