/**
 * POST /api/newsletter/unsubscribe?e=…&t=… — the one-click
 * unsubscribe endpoint named in every newsletter's List-Unsubscribe
 * header (RFC 8058). Gmail, Outlook and Yahoo call it when a reader
 * presses the "Unsubscribe" button their mail app shows next to the
 * sender. The link is signed per address, so it can only opt out the
 * address it was sent to.
 *
 * Readers who click the "Unsubscribe" text inside the email land on
 * the /unsubscribe page instead, which asks them to confirm.
 */
import { NextResponse } from "next/server";
import { recordUnsubscribe, verifyUnsubscribe } from "@/lib/newsletter/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const email = verifyUnsubscribe(url.searchParams.get("e"), url.searchParams.get("t"));
  if (!email) {
    return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }
  try {
    await recordUnsubscribe(email, "one-click");
  } catch (err) {
    console.error("[newsletter] one-click unsubscribe failed", err);
    return NextResponse.json({ error: "Try again later" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

/** Someone opened the one-click link in a browser: send them to the page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const target = new URL("/unsubscribe", url.origin);
  target.search = url.search;
  return NextResponse.redirect(target);
}
