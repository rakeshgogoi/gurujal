/**
 * GET /api/newsletter/click — the newsletter's button links here
 * first, records the click (first time only) and sends the reader on to
 * the PDF. Only signed links redirect elsewhere, so this can't be used
 * to bounce people to other sites.
 */
import { NextResponse } from "next/server";
import { newsletterConfig, recordEvent, verifyTrack } from "@/lib/newsletter/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const ed = q.get("ed");
  const url = q.get("u") ?? "";
  const email = /^https:\/\//.test(url) ? verifyTrack("click", ed, q.get("e"), q.get("t"), url) : null;
  if (!email || !ed) return NextResponse.redirect(newsletterConfig().siteUrl, 302);
  try {
    await recordEvent("click", ed, email);
  } catch (err) {
    console.error("[newsletter] could not record click", err);
  }
  return NextResponse.redirect(url, 302);
}
