"use client";

/**
 * The newsletter sender UI. Flow:
 *   1. Sign in with the admin password (also checks the mailbox login).
 *   2. Edit the email (pre-filled with the current edition) and preview it.
 *   3. Upload the contact list as a CSV (needs an EMAIL column).
 *   4. Send a test to yourself.
 *   5. Send to everyone — in small batches, up to a daily limit.
 *
 * Each email opens "Dear <First Last>," from the list, or "Dear
 * Friend / Partner," when there's no name.
 *
 * Closing the tab or hitting the mailbox's daily limit loses nothing:
 * open the page again (on any computer), upload the same list and
 * press "Resume". The server keeps a log of who each edition went to
 * and never sends the same edition to an address twice.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  cleanName,
  DEFAULT_CONTENT,
  NAME_FALLBACK,
  renderNewsletterHtml,
  type NewsletterContent,
} from "@/lib/newsletter/template";

type Recipient = { email: string; name: string };
type Failure = { email: string; error: string };
type Progress = { sent: string[]; skipped: string[]; failed: Failure[] };
type ApiResult = { email: string; status: "sent" | "already" | "skipped" | "failed"; error?: string };

const BATCH_SIZE = 10;
const PAUSE_MS = 3000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- small helpers ---------- */

function store<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked — progress just won't persist */
  }
}

function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function today(): string {
  return new Date().toLocaleDateString("en-CA");
}

/** Minimal CSV parser that copes with quoted fields and commas inside quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function readRecipients(text: string) {
  const rows = parseCsv(text.replace(/^﻿/, "")).filter((r) => r.some((c) => c.trim()));
  if (rows.length === 0) return { list: [] as Recipient[], invalid: 0, duplicates: 0 };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const hasHeader = header.some((h) => h.includes("email"));
  const emailCol = hasHeader ? header.findIndex((h) => h.includes("email")) : 0;
  const firstCol = header.findIndex((h) => h === "firstname" || h === "first name" || h === "first_name");
  const lastCol = header.findIndex((h) => h === "lastname" || h === "last name" || h === "last_name");
  const seen = new Set<string>();
  const list: Recipient[] = [];
  let invalid = 0;
  let duplicates = 0;
  for (const r of rows.slice(hasHeader ? 1 : 0)) {
    const email = (r[emailCol] ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      invalid++;
      continue;
    }
    if (seen.has(email)) {
      duplicates++;
      continue;
    }
    seen.add(email);
    const name = cleanName(r[firstCol] ?? "", r[lastCol] ?? "");
    list.push({ email, name });
  }
  return { list, invalid, duplicates };
}

/* ---------- UI bits ---------- */

const card = "rounded-3xl bg-white p-6 shadow-sm ring-1 ring-brand-soft/70 sm:p-8";
const label = "block text-sm font-semibold text-brand-ink";
const input =
  "mt-1.5 w-full rounded-xl border border-brand-soft bg-white px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal/30";
const btn =
  "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const btnPrimary = `${btn} bg-brand-teal text-white hover:bg-brand-teal-dark`;
const btnOrange = `${btn} bg-brand-orange text-white hover:opacity-90`;
const btnGhost = `${btn} bg-brand-mist text-brand-ink ring-1 ring-brand-soft hover:bg-white`;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className={card}>
      <h2 className="flex items-center gap-3 text-lg font-semibold text-brand-ink">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-teal/15 text-sm font-extrabold text-brand-teal-dark">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Notice({ tone, children }: { tone: "info" | "ok" | "warn" | "error"; children: React.ReactNode }) {
  const tones = {
    info: "bg-brand-mist text-brand-ink ring-brand-soft",
    ok: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    warn: "bg-amber-50 text-amber-900 ring-amber-200",
    error: "bg-red-50 text-red-900 ring-red-200",
  };
  return <div className={`mt-4 rounded-2xl px-4 py-3 text-sm ring-1 ${tones[tone]}`}>{children}</div>;
}

/* ---------- main component ---------- */

export function NewsletterConsole() {
  const [password, setPassword] = useState("");
  const [from, setFrom] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");
  const [checking, setChecking] = useState(false);

  const [content, setContent] = useState<NewsletterContent>(DEFAULT_CONTENT);
  const [loaded, setLoaded] = useState(false);

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [listInfo, setListInfo] = useState("");

  const [testEmail, setTestEmail] = useState("communications@gurujal.org");
  const [testState, setTestState] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const [dailyLimit, setDailyLimit] = useState(1800);
  const [progress, setProgress] = useState<Progress>({ sent: [], skipped: [], failed: [] });
  const [sentToday, setSentToday] = useState(0);
  const [running, setRunning] = useState(false);
  const [runMessage, setRunMessage] = useState<{ tone: "info" | "ok" | "warn" | "error"; text: string } | null>(null);
  const runningRef = useRef(false);

  const [stats, setStats] = useState<Stats | null>(null);
  const [statsAt, setStatsAt] = useState<Date | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  // Restore draft + session password.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser storage after mount */
    setContent(store("newsletter:draft", DEFAULT_CONTENT));
    setDailyLimit(store("newsletter:dailyLimit", 1800));
    try {
      setPassword(sessionStorage.getItem("newsletter:pw") ?? "");
    } catch {
      /* ignore */
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (loaded) save("newsletter:draft", content);
  }, [content, loaded]);

  // One progress record per edition (identified by its PDF link) and
  // list, so a new edition starts fresh — but fixing a typo in the
  // subject mid-way does not, and nobody gets the email twice.
  const campaignKey = useMemo(
    () =>
      recipients.length
        ? `newsletter:progress:${hash(content.buttonUrl)}:${hash(recipients.map((r) => r.email).join(","))}`
        : "",
    [content.buttonUrl, recipients]
  );

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- load saved progress for this edition from browser storage */
    if (campaignKey) setProgress(store(campaignKey, { sent: [], skipped: [], failed: [] }));
    const d = store("newsletter:daily", { date: "", count: 0 });
    setSentToday(d.date === today() ? d.count : 0);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [campaignKey]);

  const done = useMemo(
    () => new Set([...progress.sent, ...progress.skipped, ...progress.failed.map((f) => f.email)]),
    [progress]
  );
  const pending = useMemo(() => recipients.filter((r) => !done.has(r.email)), [recipients, done]);

  // Preview with the first named person on the list (or a sample name).
  const previewName = recipients.find((r) => r.name)?.name ?? "Aditi Sharma";
  const previewHtml = useMemo(
    () =>
      renderNewsletterHtml(content, {
        unsubscribeUrl: "#unsubscribe",
        siteUrl: "https://www.gurujal.org",
        name: previewName,
      }),
    [content, previewName]
  );

  const call = useCallback(
    async (payload: unknown) => {
      const res = await fetch("/api/newsletter/send", {
        method: "POST",
        headers: { "content-type": "application/json", "x-admin-password": password },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
      if (!res.ok) throw new Error(data.error || `Server error (${res.status})`);
      return data;
    },
    [password]
  );

  /** Merge the server's "already sent" log for this edition into progress. */
  async function syncSentFromServer(key: string): Promise<Progress> {
    let prog: Progress = store(key, { sent: [], skipped: [], failed: [] });
    const data = await call({ action: "status", editionUrl: content.buttonUrl || content.subject });
    const serverSent: string[] = data.sent ?? [];
    if (serverSent.length) {
      const have = new Set(prog.sent);
      prog = { ...prog, sent: [...prog.sent, ...serverSent.filter((e) => !have.has(e))] };
      save(key, prog);
    }
    return prog;
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setAuthError("");
    try {
      const data = await call({ action: "check" });
      setFrom(data.from);
      try {
        sessionStorage.setItem("newsletter:pw", password);
      } catch {
        /* ignore */
      }
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setChecking(false);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      setRecipients([]);
      setListInfo("That's an Excel file. In Excel choose File → Save As → “CSV UTF-8”, then upload the .csv here.");
      return;
    }
    const { list, invalid, duplicates } = readRecipients(await file.text());
    setRecipients(list);
    const named = list.filter((r) => r.name).length;
    setListInfo(
      list.length
        ? `${list.length.toLocaleString("en-IN")} addresses loaded from ${file.name}` +
            (invalid ? ` · ${invalid} rows without a valid email ignored` : "") +
            (duplicates ? ` · ${duplicates} duplicates removed` : "") +
            ` · ${named.toLocaleString("en-IN")} greeted by name, ${(list.length - named).toLocaleString("en-IN")} as “Dear ${NAME_FALLBACK}”`
        : "No email addresses found. The file needs a column headed EMAIL."
    );
    setRunMessage(null);
  }

  async function sendTest() {
    setTestState(null);
    if (!EMAIL_RE.test(testEmail.trim())) {
      setTestState({ tone: "error", text: "Enter a valid email address." });
      return;
    }
    try {
      const data = await call({ action: "send", test: true, content, recipients: [{ email: testEmail.trim() }] });
      const r: ApiResult | undefined = data.results?.[0];
      if (data.halted) setTestState({ tone: "error", text: `Mailbox refused: ${data.halted}` });
      else if (r?.status === "sent") setTestState({ tone: "ok", text: `Test sent to ${r.email}. Check the inbox (and the spam folder).` });
      else setTestState({ tone: "error", text: r?.error || "Not sent." });
    } catch (err) {
      setTestState({ tone: "error", text: (err as Error).message });
    }
  }

  // When a list is loaded, pull in who this edition already went to.
  useEffect(() => {
    if (!campaignKey || !from) return;
    let cancelled = false;
    syncSentFromServer(campaignKey)
      .then((prog) => {
        if (!cancelled) setProgress(prog);
      })
      .catch(() => {
        /* shown again when sending starts */
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync only when the edition/list changes
  }, [campaignKey, from]);

  async function run() {
    if (!campaignKey || pending.length === 0) return;
    if (
      !window.confirm(
        `Send this newsletter to ${pending.length.toLocaleString("en-IN")} people from ${from}?\n\nThis can't be undone.`
      )
    )
      return;

    runningRef.current = true;
    setRunning(true);
    setRunMessage({ tone: "info", text: "Sending… keep this tab open." });

    let prog: Progress;
    try {
      prog = await syncSentFromServer(campaignKey);
      setProgress(prog);
    } catch (err) {
      runningRef.current = false;
      setRunning(false);
      setRunMessage({ tone: "error", text: `Couldn't check who has already received this edition: ${(err as Error).message}` });
      return;
    }
    let daily = store("newsletter:daily", { date: today(), count: 0 });
    if (daily.date !== today()) daily = { date: today(), count: 0 };

    const isDone = (email: string) =>
      prog.sent.includes(email) || prog.skipped.includes(email) || prog.failed.some((f) => f.email === email);
    let queue = recipients.filter((r) => !isDone(r.email));

    try {
      while (runningRef.current && queue.length) {
        const room = dailyLimit - daily.count;
        if (room <= 0) {
          setRunMessage({
            tone: "warn",
            text: `Today's limit of ${dailyLimit.toLocaleString("en-IN")} emails is reached. Come back tomorrow, upload the same list and press Resume.`,
          });
          break;
        }
        const batch = queue.slice(0, Math.min(BATCH_SIZE, room));
        const data = await call({ action: "send", content, recipients: batch.map((r) => ({ email: r.email, name: r.name })) });
        const results: ApiResult[] = data.results ?? [];
        prog = {
          sent: [
            ...prog.sent,
            ...results.filter((r) => r.status === "sent" || r.status === "already").map((r) => r.email),
          ],
          skipped: [...prog.skipped, ...results.filter((r) => r.status === "skipped").map((r) => r.email)],
          failed: [
            ...prog.failed,
            ...results.filter((r) => r.status === "failed").map((r) => ({ email: r.email, error: r.error || "Failed" })),
          ],
        };
        daily = { date: today(), count: daily.count + results.filter((r) => r.status === "sent").length };
        save(campaignKey, prog);
        save("newsletter:daily", daily);
        setProgress(prog);
        setSentToday(daily.count);
        queue = queue.filter((r) => !isDone(r.email));

        if (data.halted) {
          setRunMessage({
            tone: "warn",
            text: `The mailbox stopped accepting emails: “${data.halted}”. This usually means the daily sending limit is reached. Try Resume again tomorrow.`,
          });
          break;
        }
        if (queue.length && runningRef.current) await new Promise((r) => setTimeout(r, PAUSE_MS));
      }
      if (queue.length === 0) setRunMessage({ tone: "ok", text: "All done — every address on the list has been processed." });
      else if (!runningRef.current) setRunMessage({ tone: "info", text: "Paused. Press Resume to continue." });
    } catch (err) {
      setRunMessage({ tone: "error", text: `Stopped: ${(err as Error).message} Press Resume to try again.` });
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }

  function retryFailed() {
    if (!campaignKey) return;
    const next = { ...progress, failed: [] };
    save(campaignKey, next);
    setProgress(next);
  }

  function downloadReport() {
    const rows = [
      ["email", "status", "detail"],
      ...progress.sent.map((e) => [e, "sent", ""]),
      ...progress.skipped.map((e) => [e, "skipped", "unsubscribed"]),
      ...progress.failed.map((f) => [f.email, "failed", f.error]),
      ...pending.map((r) => [r.email, "not sent yet", ""]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "newsletter-report.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const edition = (content.buttonUrl || content.subject).trim();

  async function loadStats() {
    setStatsLoading(true);
    setStatsError("");
    try {
      setStats((await call({ action: "stats", editionUrl: edition })) as Stats);
      setStatsAt(new Date());
    } catch (err) {
      setStatsError((err as Error).message);
    } finally {
      setStatsLoading(false);
    }
  }

  function downloadResults() {
    if (!stats) return;
    const opened = new Set([...stats.opened, ...stats.clicked]);
    const clicked = new Set(stats.clicked);
    const bounced = new Set(stats.bounced);
    const names = new Map(recipients.map((r) => [r.email, r.name]));
    const rows = [
      ["email", "name", "status", "opened", "clicked button"],
      ...stats.sent.map((e) => [
        e,
        names.get(e) ?? "",
        bounced.has(e) ? "bounced" : "delivered",
        opened.has(e) ? "yes" : "",
        clicked.has(e) ? "yes" : "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "newsletter-results.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /* ---------- render ---------- */

  if (!from) {
    return (
      <div className="bg-brand-mist">
        <div className="mx-auto max-w-md px-6 py-20">
          <form onSubmit={signIn} className={card}>
            <h1 className="text-2xl font-semibold text-brand-ink">Newsletter sender</h1>
            <p className="mt-2 text-sm text-brand-muted">For the GuruJal communications team.</p>
            <label className={`${label} mt-6`} htmlFor="pw">
              Admin password
            </label>
            <input
              id="pw"
              type="password"
              autoComplete="current-password"
              className={input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {authError && <Notice tone="error">{authError}</Notice>}
            <button type="submit" className={`${btnPrimary} mt-6 w-full`} disabled={!password || checking}>
              {checking ? "Checking…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const total = recipients.length;
  const pct = total ? Math.round(((total - pending.length) / total) * 100) : 0;
  const started = progress.sent.length + progress.skipped.length + progress.failed.length > 0;

  return (
    <div className="bg-brand-mist">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight text-brand-ink">Newsletter sender</h1>
          <p className="mt-2 text-sm text-brand-muted">
            Sending as <strong className="text-brand-ink">{from}</strong>
          </p>
        </header>

        <Step n={1} title="Write the email">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className={label} htmlFor="subject">Subject</label>
                <input id="subject" className={input} value={content.subject} onChange={(e) => setContent({ ...content, subject: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="pre">Preview line (shown in the inbox after the subject)</label>
                <input id="pre" className={input} value={content.preheader} onChange={(e) => setContent({ ...content, preheader: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="body">Message</label>
                <textarea id="body" rows={16} className={`${input} font-mono text-[13px] leading-relaxed`} value={content.body} onChange={(e) => setContent({ ...content, body: e.target.value })} />
                <p className="mt-1.5 text-xs text-brand-muted">
                  Blank line = new paragraph · **bold** · *italic* · a line with just [[BUTTON]] puts the button there.
                  {"{{NAME}}"} = the reader&apos;s name, or “{NAME_FALLBACK}” if the list has none.
                  The signature and unsubscribe link are added automatically.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="bl">Button text</label>
                  <input id="bl" className={input} value={content.buttonLabel} onChange={(e) => setContent({ ...content, buttonLabel: e.target.value })} />
                </div>
                <div>
                  <label className={label} htmlFor="bu">Button link (the PDF)</label>
                  <input id="bu" className={input} value={content.buttonUrl} onChange={(e) => setContent({ ...content, buttonUrl: e.target.value })} />
                </div>
              </div>
              <button type="button" className={btnGhost} disabled={running} onClick={() => setContent(DEFAULT_CONTENT)}>
                Reset to the July–October 2026 edition
              </button>
            </div>
            <div>
              <p className={label}>
                Preview <span className="font-normal text-brand-muted">— as {previewName} would see it</span>
              </p>
              <iframe title="Email preview" srcDoc={previewHtml} className="mt-1.5 h-[640px] w-full rounded-2xl bg-white ring-1 ring-brand-soft" />
            </div>
          </div>
        </Step>

        <Step n={2} title="Send a test to yourself">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className={label} htmlFor="test">Test address</label>
              <input id="test" className={input} value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
            </div>
            <button type="button" className={btnPrimary} onClick={sendTest} disabled={running}>
              Send test
            </button>
          </div>
          {testState && <Notice tone={testState.tone}>{testState.text}</Notice>}
          <p className="mt-3 text-xs text-brand-muted">
            Open the test on a phone and a computer, click the button and the social icons, and check it didn&apos;t land in spam before sending to everyone.
          </p>
        </Step>

        <Step n={3} title="Upload the contact list">
          <label className={label} htmlFor="csv">CSV file with an EMAIL column</label>
          <input
            id="csv"
            type="file"
            accept=".csv,text/csv,.xlsx"
            disabled={running}
            onChange={(e) => onFile(e.target.files?.[0])}
            className="mt-2 block w-full text-sm text-brand-muted file:mr-4 file:rounded-full file:border-0 file:bg-brand-teal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
          {listInfo && <Notice tone={recipients.length ? "ok" : "warn"}>{listInfo}</Notice>}
        </Step>

        <Step n={4} title="Send to everyone">
          {total === 0 ? (
            <p className="text-sm text-brand-muted">Upload the contact list first.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  ["On the list", total],
                  ["Sent", progress.sent.length],
                  ["Unsubscribed (skipped)", progress.skipped.length],
                  ["Failed", progress.failed.length],
                  ["Still to send", pending.length],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-brand-mist p-4 ring-1 ring-brand-soft/70">
                    <div className="text-2xl font-extrabold text-brand-ink">{Number(v).toLocaleString("en-IN")}</div>
                    <div className="mt-1 text-xs font-semibold text-brand-muted">{k}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-brand-mist ring-1 ring-brand-soft/70">
                <div className="h-full bg-brand-teal transition-all" style={{ width: `${pct}%` }} />
              </div>

              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
                <div>
                  <label className={label} htmlFor="limit">Daily limit</label>
                  <input
                    id="limit"
                    type="number"
                    min={1}
                    className={`${input} w-40`}
                    value={dailyLimit}
                    disabled={running}
                    onChange={(e) => {
                      const v = Math.max(1, Number(e.target.value) || 1);
                      setDailyLimit(v);
                      save("newsletter:dailyLimit", v);
                    }}
                  />
                </div>
                <p className="text-sm text-brand-muted sm:pb-2.5">
                  Sent today: <strong className="text-brand-ink">{sentToday.toLocaleString("en-IN")}</strong>
                </p>
              </div>
              <p className="mt-2 text-xs text-brand-muted">
                Your email provider caps how many emails one mailbox can send per day (Google Workspace: 2,000, including your normal mail). Keep this a little below the cap.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {running ? (
                  <button type="button" className={btnGhost} onClick={() => (runningRef.current = false)}>
                    Pause
                  </button>
                ) : (
                  <button type="button" className={btnOrange} onClick={run} disabled={pending.length === 0}>
                    {started ? `Resume (${pending.length.toLocaleString("en-IN")} left)` : `Send to ${pending.length.toLocaleString("en-IN")} people`}
                  </button>
                )}
                {progress.failed.length > 0 && !running && (
                  <button type="button" className={btnGhost} onClick={retryFailed}>
                    Retry {progress.failed.length} failed
                  </button>
                )}
                {started && (
                  <button type="button" className={btnGhost} onClick={downloadReport}>
                    Download report (CSV)
                  </button>
                )}
              </div>
              {runMessage && <Notice tone={runMessage.tone}>{runMessage.text}</Notice>}

              {progress.failed.length > 0 && (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer font-semibold text-brand-ink">Failed addresses</summary>
                  <ul className="mt-2 max-h-60 space-y-1 overflow-auto text-xs text-brand-muted">
                    {progress.failed.map((f) => (
                      <li key={f.email}>
                        <strong className="text-brand-ink">{f.email}</strong> — {f.error}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </Step>

        <Step n={5} title="Results">
          <p className="text-sm text-brand-muted">
            For the edition with this button link. Results build up over the days after sending; press Refresh to update.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} onClick={loadStats} disabled={statsLoading || !edition}>
              {statsLoading ? "Loading…" : stats ? "Refresh" : "Show results"}
            </button>
            {stats && stats.sent.length > 0 && (
              <button type="button" className={btnGhost} onClick={downloadResults}>
                Download results (CSV)
              </button>
            )}
          </div>
          {statsError && <Notice tone="error">{statsError}</Notice>}
          {stats && <ResultsTiles stats={stats} at={statsAt} />}
        </Step>
      </div>
    </div>
  );
}

type Stats = {
  sent: string[];
  opened: string[];
  clicked: string[];
  bounced: string[];
  bounceError: string | null;
};

function ResultsTiles({ stats, at }: { stats: Stats; at: Date | null }) {
  const sent = stats.sent.length;
  const bounced = stats.bounced.length;
  const delivered = sent - bounced;
  const opened = new Set([...stats.opened, ...stats.clicked]).size;
  const clicked = new Set(stats.clicked).size;
  const pct = (n: number) => (delivered > 0 ? `${Math.round((n / delivered) * 1000) / 10}%` : "—");
  const tiles: [string, number, string][] = [
    ["Sent", sent, ""],
    ["Delivered", delivered, sent ? `${Math.round((delivered / sent) * 1000) / 10}% of sent` : ""],
    ["Bounced", bounced, ""],
    ["Opened", opened, `${pct(opened)} of delivered`],
    ["Clicked the button", clicked, `${pct(clicked)} of delivered`],
  ];
  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map(([k, v, sub]) => (
          <div key={k} className="rounded-2xl bg-brand-mist p-4 ring-1 ring-brand-soft/70">
            <div className="text-2xl font-extrabold text-brand-ink">{v.toLocaleString("en-IN")}</div>
            <div className="mt-1 text-xs font-semibold text-brand-muted">{k}</div>
            {sub && <div className="mt-0.5 text-[11px] text-brand-muted">{sub}</div>}
          </div>
        ))}
      </div>
      {stats.bounceError && <Notice tone="warn">{stats.bounceError} Delivered and bounced counts may be off.</Notice>}
      <p className="mt-3 text-xs leading-relaxed text-brand-muted">
        {at && <>Updated {at.toLocaleTimeString("en-IN")}. </>}
        Delivered = sent minus the bounce notices that came back to the mailbox. Opens are approximate: they are
        counted when the email&apos;s images load, so people who block images are missed (unless they click), and
        Apple Mail may count some emails as opened automatically. Clicks are exact. Test emails aren&apos;t counted.
      </p>
    </>
  );
}
