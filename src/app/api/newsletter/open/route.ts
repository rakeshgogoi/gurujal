/**
 * GET /api/newsletter/open — the 1×1 image in each newsletter. Loading
 * it records that the email was opened (first time only). Always
 * returns the image, so a bad or old link shows nothing broken.
 */
import { recordEvent, verifyTrack } from "@/lib/newsletter/server";

export const dynamic = "force-dynamic";

// Transparent 1×1 GIF.
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const ed = q.get("ed");
  const email = verifyTrack("open", ed, q.get("e"), q.get("t"));
  if (email && ed) {
    try {
      await recordEvent("open", ed, email);
    } catch (err) {
      console.error("[newsletter] could not record open", err);
    }
  }
  return new Response(new Uint8Array(GIF), {
    headers: {
      "content-type": "image/gif",
      "cache-control": "no-store, no-cache, must-revalidate, private",
    },
  });
}
