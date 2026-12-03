/**
 * Server-only newsletter helpers: settings, admin password check,
 * signed unsubscribe links, the mail connection and the opt-out list.
 *
 * Mail goes out through GuruJal's own mailbox (communications@gurujal.org)
 * over SMTP — the same way a mail app like Outlook or Thunderbird
 * sends — so no newsletter service is involved. Opt-outs are kept in
 * the site's existing Sanity dataset as `newsletterUnsubscribe` docs.
 *
 * Environment variables (Vercel → Settings → Environment Variables):
 *   SMTP_HOST                   e.g. smtp.resend.com / smtp.gmail.com
 *   SMTP_PORT                   465 (SSL) or 587 (STARTTLS); default 465
 *   SMTP_USER                   the login name ("resend" for Resend,
 *                               the email address for a mailbox)
 *   SMTP_PASS                   the API key / app password
 *   NEWSLETTER_FROM             sender address, e.g. newsletter@gurujal.org
 *                               (defaults to SMTP_USER when that is an
 *                               address). The sender name is always "GuruJal".
 *   NEWSLETTER_REPLY_TO         optional, default communications@gurujal.org
 *   NEWSLETTER_ADMIN_PASSWORD   password for /admin/newsletter
 *   NEWSLETTER_SECRET           long random string that signs
 *                               unsubscribe links (never change it
 *                               once emails are out, or old links break)
 *   SANITY_WRITE_TOKEN          already used by publication leads
 * See NEWSLETTER_SETUP.md.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import nodemailer, { type Transporter } from "nodemailer";
import {
  getSanityServerClient,
  hasSanityWriteToken,
} from "../../../sanity/lib/server-client";
import { isSanityConfigured } from "../../../sanity/env";
import { SITE_URL } from "./template";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function newsletterConfig() {
  const user = process.env.SMTP_USER ?? "";
  // NEWSLETTER_FROM may be a bare address or "Name <address>"; either
  // way the email shows "GuruJal" as the sender name.
  const fromSetting = process.env.NEWSLETTER_FROM ?? "";
  const fromAddress =
    fromSetting.match(/<([^>]+)>/)?.[1]?.trim() ||
    fromSetting.trim() ||
    (user.includes("@") ? user : "");
  return {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT || 465),
    user,
    pass: process.env.SMTP_PASS ?? "",
    fromAddress,
    from: fromAddress ? `GuruJal <${fromAddress}>` : "",
    replyTo: process.env.NEWSLETTER_REPLY_TO || "communications@gurujal.org",
    adminPassword: process.env.NEWSLETTER_ADMIN_PASSWORD ?? "",
    secret: process.env.NEWSLETTER_SECRET ?? "",
    siteUrl: (process.env.NEWSLETTER_SITE_URL || SITE_URL).replace(/\/$/, ""),
  };
}

/** Names of required settings that are missing (empty = ready). */
export function missingSettings(): string[] {
  const c = newsletterConfig();
  const missing: string[] = [];
  if (!c.host) missing.push("SMTP_HOST");
  if (!c.user) missing.push("SMTP_USER");
  if (!EMAIL_RE.test(c.fromAddress)) missing.push("NEWSLETTER_FROM");
  if (!c.pass) missing.push("SMTP_PASS");
  if (!c.adminPassword) missing.push("NEWSLETTER_ADMIN_PASSWORD");
  if (!c.secret) missing.push("NEWSLETTER_SECRET");
  if (!isSanityConfigured || !hasSanityWriteToken())
    missing.push("SANITY_WRITE_TOKEN");
  return missing;
}

/** Constant-time password comparison. */
export function checkAdminPassword(given: string | null): boolean {
  const expected = newsletterConfig().adminPassword;
  if (!expected || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/* ---------- Signed unsubscribe links ---------- */

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function sign(email: string): string {
  return createHmac("sha256", newsletterConfig().secret)
    .update(normaliseEmail(email))
    .digest("base64url")
    .slice(0, 32);
}

export function unsubscribeParams(email: string): { e: string; t: string } {
  return {
    e: Buffer.from(normaliseEmail(email)).toString("base64url"),
    t: sign(email),
  };
}

/** Link for the visible "Unsubscribe" text (opens a confirm page). */
export function unsubscribePageUrl(email: string): string {
  const { e, t } = unsubscribeParams(email);
  return `${newsletterConfig().siteUrl}/unsubscribe?e=${e}&t=${t}`;
}

/** Link for the mail app's own one-click "Unsubscribe" button. */
export function unsubscribeOneClickUrl(email: string): string {
  const { e, t } = unsubscribeParams(email);
  return `${newsletterConfig().siteUrl}/api/newsletter/unsubscribe?e=${e}&t=${t}`;
}

/** Returns the email if the link is genuine, otherwise null. */
export function verifyUnsubscribe(
  e: string | null | undefined,
  t: string | null | undefined
): string | null {
  if (!e || !t || !newsletterConfig().secret) return null;
  let email: string;
  try {
    email = Buffer.from(e, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!EMAIL_RE.test(email)) return null;
  const expected = Buffer.from(sign(email));
  const given = Buffer.from(t);
  if (expected.length !== given.length) return null;
  return timingSafeEqual(expected, given) ? normaliseEmail(email) : null;
}

/* ---------- Opt-out list (Sanity) ---------- */

/** Idempotent: one document per address, keyed by a hash of it. */
export async function recordUnsubscribe(
  email: string,
  source: "link" | "one-click"
): Promise<void> {
  const clean = normaliseEmail(email);
  const id = `newsletterUnsubscribe.${createHash("sha256").update(clean).digest("hex").slice(0, 32)}`;
  await getSanityServerClient().createIfNotExists({
    _id: id,
    _type: "newsletterUnsubscribe",
    email: clean,
    source,
    unsubscribedAt: new Date().toISOString(),
  });
}

/** Which of these addresses have opted out. */
export async function findUnsubscribed(emails: string[]): Promise<Set<string>> {
  if (emails.length === 0) return new Set();
  const found = await getSanityServerClient().fetch<string[]>(
    `*[_type == "newsletterUnsubscribe" && email in $emails].email`,
    { emails: emails.map(normaliseEmail) }
  );
  return new Set(found);
}

/* ---------- Send log (Sanity) ----------
 * One document per edition (identified by its PDF link) listing every
 * address it has been sent to. The send route checks it before every
 * email, so nobody gets the same edition twice, even if sending is
 * continued from another computer or browser. The id contains dots,
 * which keeps the document private: Sanity only returns such
 * documents to requests carrying a token.
 */

function sendLogId(editionUrl: string): string {
  return `newsletter.sendlog.${createHash("sha256").update(editionUrl).digest("hex").slice(0, 32)}`;
}

export async function getSentAddresses(editionUrl: string): Promise<Set<string>> {
  const doc = await getSanityServerClient().getDocument<{ sent?: string[] }>(
    sendLogId(editionUrl)
  );
  return new Set(doc?.sent ?? []);
}

export async function recordSent(editionUrl: string, emails: string[]): Promise<void> {
  if (emails.length === 0) return;
  const id = sendLogId(editionUrl);
  await getSanityServerClient()
    .transaction()
    .createIfNotExists({ _id: id, _type: "newsletterSendLog", edition: editionUrl, sent: [] })
    .patch(id, (p) => p.setIfMissing({ sent: [] }).append("sent", emails))
    .commit();
}

/* ---------- Mail connection ---------- */

let transporter: Transporter | null = null;

export function getTransporter(): Transporter {
  if (!transporter) {
    const c = newsletterConfig();
    transporter = nodemailer.createTransport({
      host: c.host,
      port: c.port,
      secure: c.port === 465,
      auth: { user: c.user, pass: c.pass },
      // One connection reused for a whole batch, one message at a time.
      pool: true,
      maxConnections: 1,
    });
  }
  return transporter;
}

/**
 * Errors that mean "stop sending for now" rather than "this one
 * address is bad": wrong login, daily quota reached, rate limiting.
 */
export function isHaltingError(err: unknown): boolean {
  const e = err as { responseCode?: number; code?: string; message?: string };
  const msg = (e?.message ?? "").toLowerCase();
  if (e?.code === "EAUTH" || e?.code === "ECONNECTION" || e?.code === "ETIMEDOUT") return true;
  if (e?.responseCode === 421 || e?.responseCode === 454 || e?.responseCode === 535) return true;
  return /quota|limit exceeded|rate limit|too many|sending limit|daily user sending/.test(msg);
}

/* ---------- Analytics: opens, clicks, bounces ----------
 * Each email carries a 1×1 image (opens) and a button link that passes
 * through the site (clicks), both signed so nobody can fake them. The
 * first open/click per address per edition is stored in Sanity as a
 * private `newsletterEvent` document. Bounces are read from the
 * sending mailbox's inbox over IMAP with the same login as SMTP.
 */

/** Short id for an edition (the same hash the send log uses). */
export function editionKey(editionUrl: string): string {
  return createHash("sha256").update(editionUrl).digest("hex").slice(0, 32);
}

type TrackKind = "open" | "click";

function signTrack(kind: TrackKind, ed: string, email: string, url = ""): string {
  return createHmac("sha256", newsletterConfig().secret)
    .update(`${kind}|${ed}|${normaliseEmail(email)}|${url}`)
    .digest("base64url")
    .slice(0, 24);
}

export function trackOpenUrl(editionUrl: string, email: string): string {
  const ed = editionKey(editionUrl);
  const e = Buffer.from(normaliseEmail(email)).toString("base64url");
  return `${newsletterConfig().siteUrl}/api/newsletter/open?ed=${ed}&e=${e}&t=${signTrack("open", ed, email)}`;
}

export function trackClickUrl(editionUrl: string, email: string, url: string): string {
  const ed = editionKey(editionUrl);
  const e = Buffer.from(normaliseEmail(email)).toString("base64url");
  const u = encodeURIComponent(url);
  return `${newsletterConfig().siteUrl}/api/newsletter/click?ed=${ed}&e=${e}&u=${u}&t=${signTrack("click", ed, email, url)}`;
}

/** The email the tracking link belongs to, or null if it's not genuine. */
export function verifyTrack(
  kind: TrackKind,
  ed: string | null,
  e: string | null,
  t: string | null,
  url = ""
): string | null {
  if (!ed || !e || !t || !/^[0-9a-f]{32}$/.test(ed) || !newsletterConfig().secret) return null;
  const email = Buffer.from(e, "base64url").toString("utf8");
  if (!EMAIL_RE.test(email)) return null;
  const expected = Buffer.from(signTrack(kind, ed, email, url));
  const given = Buffer.from(t);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return normaliseEmail(email);
}

/** Records the first open/click of an edition by an address (idempotent). */
export async function recordEvent(kind: TrackKind, ed: string, email: string): Promise<void> {
  const who = createHash("sha256").update(email).digest("hex").slice(0, 24);
  await getSanityServerClient().createIfNotExists({
    _id: `newsletter.${kind}.${ed}.${who}`,
    _type: "newsletterEvent",
    kind,
    edition: ed,
    email,
    at: new Date().toISOString(),
  });
}

export async function getEvents(
  editionUrl: string
): Promise<{ opened: string[]; clicked: string[] }> {
  const rows = await getSanityServerClient().fetch<{ kind: TrackKind; email: string }[]>(
    `*[_type == "newsletterEvent" && edition == $ed]{kind, email}`,
    { ed: editionKey(editionUrl) }
  );
  return {
    opened: rows.filter((r) => r.kind === "open").map((r) => r.email),
    clicked: rows.filter((r) => r.kind === "click").map((r) => r.email),
  };
}

/**
 * Addresses that bounced: reads the delivery-failure notices that
 * came back to the sending mailbox. Only works for mailboxes with IMAP
 * (Google Workspace: on by default; IMAP_HOST overrides the server).
 */
export async function getBouncedAddresses(since: Date): Promise<Set<string>> {
  const c = newsletterConfig();
  const host =
    process.env.IMAP_HOST ||
    (c.host === "smtp.gmail.com" ? "imap.gmail.com" : c.host.replace(/^smtp(out)?\./, "imap."));
  const { ImapFlow } = await import("imapflow");
  const client = new ImapFlow({
    host,
    port: 993,
    secure: true,
    auth: { user: c.user, pass: c.pass },
    logger: false,
  });
  const bounced = new Set<string>();
  await client.connect();
  try {
    // Gmail's "All Mail" also catches notices that were archived.
    const boxes = await client.list();
    const all = boxes.find((b) => b.specialUse === "\\All")?.path ?? "INBOX";
    const lock = await client.getMailboxLock(all);
    try {
      const uids = await client.search(
        {
          since,
          or: [{ from: "mailer-daemon" }, { from: "postmaster" }, { subject: "Delivery Status Notification" }, { subject: "Undeliver" }],
        },
        { uid: true }
      );
      const list = (uids || []).slice(-3000);
      if (list.length) {
        for await (const msg of client.fetch(list, { source: { maxLength: 20000 } }, { uid: true })) {
          const text = msg.source?.toString("utf8") ?? "";
          const found = [
            ...text.matchAll(/X-Failed-Recipients:\s*([^\r\n]+)/gi),
            ...text.matchAll(/Final-Recipient:\s*rfc822;\s*<?([^\s>]+)/gi),
          ];
          for (const m of found) {
            for (const addr of m[1].split(",")) {
              const a = normaliseEmail(addr.replace(/[<>]/g, ""));
              if (EMAIL_RE.test(a)) bounced.add(a);
            }
          }
        }
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
  return bounced;
}

/** When this edition's send log was started (for the bounce search). */
export async function getSendLogStart(editionUrl: string): Promise<Date | null> {
  const doc = await getSanityServerClient().getDocument<{ _createdAt?: string }>(
    `newsletter.sendlog.${editionKey(editionUrl)}`
  );
  return doc?._createdAt ? new Date(doc._createdAt) : null;
}
