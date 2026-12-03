/**
 * POST /api/newsletter/send — used only by /admin/newsletter.
 *
 * Every request must carry the admin password in the
 * `x-admin-password` header; without it this route refuses to send
 * anything (otherwise anyone could send mail as GuruJal).
 *
 * Body: { action: "check" } — confirms the settings and mailbox login.
 *       { action: "status", editionUrl } — addresses this edition has
 *         already been sent to (from the send log in Sanity).
 *       { action: "stats", editionUrl } — results for an edition: who it
 *         was sent to, opened, clicked the button, and bounced.
 *       { action: "send", content, recipients: [{ email, name }], test? }
 *         — sends one personal email per recipient ("Dear <name>,"),
 *           skipping anyone on the opt-out list and anyone this edition
 *           already went to. Small batches only (max 25); the admin
 *           page loops, so no single request runs for long.
 *
 * Returns per-address results. If the mailbox refuses to continue
 * (daily quota, rate limit, wrong login) it stops and returns
 * `halted` with the reason, so the page can pause instead of burning
 * through the list with failures.
 */
import { NextResponse } from "next/server";
import {
  checkAdminPassword,
  EMAIL_RE,
  findUnsubscribed,
  getBouncedAddresses,
  getEvents,
  getSendLogStart,
  getSentAddresses,
  getTransporter,
  isHaltingError,
  missingSettings,
  newsletterConfig,
  normaliseEmail,
  recordSent,
  trackClickUrl,
  trackOpenUrl,
  unsubscribeOneClickUrl,
  unsubscribePageUrl,
} from "@/lib/newsletter/server";
import {
  renderNewsletterHtml,
  renderNewsletterText,
  type NewsletterContent,
} from "@/lib/newsletter/template";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BATCH = 25;

type Result = {
  email: string;
  status: "sent" | "already" | "skipped" | "failed";
  error?: string;
};

function readContent(raw: unknown): NewsletterContent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (k: string) => (typeof r[k] === "string" ? (r[k] as string) : "");
  const content = {
    subject: str("subject").trim(),
    preheader: str("preheader").trim(),
    body: str("body"),
    buttonLabel: str("buttonLabel").trim(),
    buttonUrl: str("buttonUrl").trim(),
  };
  if (!content.subject || !content.body.trim()) return null;
  if (content.buttonUrl && !/^https:\/\//.test(content.buttonUrl)) return null;
  return content;
}

export async function POST(request: Request) {
  if (!checkAdminPassword(request.headers.get("x-admin-password"))) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const missing = missingSettings();
  if (missing.length) {
    return NextResponse.json(
      { error: `Not set up yet. Missing settings: ${missing.join(", ")}.` },
      { status: 500 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const config = newsletterConfig();

  if (body.action === "check") {
    try {
      await getTransporter().verify();
      return NextResponse.json({ ok: true, from: config.from });
    } catch (err) {
      return NextResponse.json(
        { error: `Could not log in to the mailbox: ${(err as Error).message}` },
        { status: 502 }
      );
    }
  }

  if (body.action === "status") {
    const editionUrl = typeof body.editionUrl === "string" ? body.editionUrl.trim() : "";
    if (!editionUrl) return NextResponse.json({ sent: [] });
    const sent = await getSentAddresses(editionUrl);
    return NextResponse.json({ sent: [...sent] });
  }

  if (body.action === "stats") {
    const editionUrl = typeof body.editionUrl === "string" ? body.editionUrl.trim() : "";
    if (!editionUrl) return NextResponse.json({ error: "No edition link." }, { status: 400 });
    const [sent, events, start] = await Promise.all([
      getSentAddresses(editionUrl),
      getEvents(editionUrl),
      getSendLogStart(editionUrl),
    ]);
    let bounced: string[] = [];
    let bounceError: string | null = null;
    if (start) {
      try {
        // A day's margin: notices can arrive before the log's timestamp.
        const found = await getBouncedAddresses(new Date(start.getTime() - 86_400_000));
        bounced = [...found].filter((e) => sent.has(e));
      } catch (err) {
        bounceError = `Couldn't read bounce notices from the mailbox: ${(err as Error).message}`;
      }
    }
    return NextResponse.json({
      sent: [...sent],
      opened: events.opened.filter((e) => sent.has(e)),
      clicked: events.clicked.filter((e) => sent.has(e)),
      bounced,
      bounceError,
    });
  }

  if (body.action !== "send") {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  const content = readContent(body.content);
  if (!content) {
    return NextResponse.json(
      { error: "Subject and message are required; the link must start with https://." },
      { status: 400 }
    );
  }

  const list = Array.isArray(body.recipients) ? body.recipients : [];
  const recipients = list
    .map((r) => (r && typeof r === "object" ? (r as { email?: unknown; name?: unknown }) : {}))
    .filter((r): r is { email: string; name?: unknown } => typeof r.email === "string")
    .map((r) => ({
      email: normaliseEmail(r.email),
      // cleanName runs again inside the template; this just caps length.
      name: typeof r.name === "string" ? r.name.slice(0, 120) : "",
    }));
  const emails = recipients.map((r) => r.email);
  if (emails.length === 0 || emails.length > MAX_BATCH) {
    return NextResponse.json(
      { error: `Send between 1 and ${MAX_BATCH} addresses per request.` },
      { status: 400 }
    );
  }

  const isTest = body.test === true;
  // Test sends go to the team's own address even if it once opted out.
  const optedOut = isTest ? new Set<string>() : await findUnsubscribed(emails);
  // The edition is identified by its PDF link; test sends aren't logged.
  const edition = content.buttonUrl || content.subject;
  const alreadySent = isTest ? new Set<string>() : await getSentAddresses(edition);
  const subject = isTest ? `[TEST] ${content.subject}` : content.subject;
  const transporter = getTransporter();

  const results: Result[] = [];
  let halted: string | null = null;

  for (const { email, name } of recipients) {
    if (halted) break;
    if (!EMAIL_RE.test(email)) {
      results.push({ email, status: "failed", error: "Not a valid address" });
      continue;
    }
    if (optedOut.has(email)) {
      results.push({ email, status: "skipped", error: "Unsubscribed" });
      continue;
    }
    if (alreadySent.has(email)) {
      results.push({ email, status: "already" });
      continue;
    }
    const pageUrl = unsubscribePageUrl(email);
    // Tests aren't counted in the results.
    const tracking =
      isTest || !content.buttonUrl
        ? {}
        : {
            buttonHref: trackClickUrl(edition, email, content.buttonUrl),
            openPixelUrl: trackOpenUrl(edition, email),
          };
    try {
      await transporter.sendMail({
        from: config.from,
        to: email,
        replyTo: config.replyTo,
        subject,
        html: renderNewsletterHtml(content, { unsubscribeUrl: pageUrl, siteUrl: config.siteUrl, name, ...tracking }),
        text: renderNewsletterText(content, { unsubscribeUrl: pageUrl, siteUrl: config.siteUrl, name }),
        headers: {
          // Lets Gmail / Outlook / Yahoo show their own "Unsubscribe"
          // button, which posts straight to our one-click endpoint.
          "List-Unsubscribe": `<${unsubscribeOneClickUrl(email)}>, <mailto:${config.replyTo}?subject=Unsubscribe>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      results.push({ email, status: "sent" });
    } catch (err) {
      const message = (err as Error).message || "Send failed";
      if (isHaltingError(err)) {
        halted = message;
        // This address wasn't sent; leave it for the next run.
      } else {
        results.push({ email, status: "failed", error: message });
      }
    }
  }

  if (!isTest) {
    const sentNow = results.filter((r) => r.status === "sent").map((r) => r.email);
    try {
      await recordSent(edition, sentNow);
    } catch (err) {
      // The emails did go out; stop the run so the log can't fall behind.
      console.error("[newsletter] could not update send log", err);
      halted ??= "Emails were sent but the send log could not be updated. Wait a minute, then press Resume.";
    }
  }

  return NextResponse.json({ results, halted });
}
