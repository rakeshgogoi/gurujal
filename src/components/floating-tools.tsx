"use client";

import { useEffect, useRef, useState } from "react";
import { ChatMarkdown } from "./chat-markdown";

/**
 * Floating UI tools that sit above the page content:
 *   - Language picker on the bottom-left — English / Hindi via Google
 *     Translate.
 *   - GuruJal Assistant on the bottom-right — an AI chat about GuruJal.
 *
 * Both are present on every page via the root layout. They are
 * positioned with `fixed` and a high z-index so they float above
 * marquees, slides and section background blobs.
 */
export function FloatingTools() {
  return (
    <>
      <LanguagePicker />
      <AiAssistant />
    </>
  );
}

type LangCode = "EN" | "HI";

const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "EN", label: "English" },
  { code: "HI", label: "हिन्दी (Hindi)" },
];

/** Read the current Google Translate target language from the `googtrans`
 *  cookie (format: `/en/hi`). Returns "EN" when the cookie is missing
 *  or points back to source. */
function readActiveLang(): LangCode {
  if (typeof document === "undefined") return "EN";
  const m = document.cookie.match(/googtrans=\/en\/(\w+)/);
  return m && m[1].toLowerCase() === "hi" ? "HI" : "EN";
}

/** Write or clear the `googtrans` cookie on both the bare host and the
 *  apex domain (Google Translate looks at both), then full-reload so
 *  the widget picks up the new state. */
function setLanguage(target: LangCode) {
  const expire = "Thu, 01 Jan 1970 00:00:01 GMT";
  const host = window.location.hostname;
  // Apex domain helper — strips a single subdomain so e.g.
  // "www.gurujal.org" → ".gurujal.org". On bare hosts (localhost,
  // gurujal.vercel.app first segment), the dot-prefixed variant is a
  // no-op which is fine.
  const apex = "." + host.split(".").slice(-2).join(".");

  if (target === "EN") {
    document.cookie = `googtrans=; path=/; expires=${expire}`;
    document.cookie = `googtrans=; path=/; domain=${apex}; expires=${expire}`;
  } else {
    document.cookie = `googtrans=/en/hi; path=/`;
    document.cookie = `googtrans=/en/hi; path=/; domain=${apex}`;
  }
  window.location.reload();
}

function LanguagePicker() {
  const [open, setOpen] = useState(false);
  // SSR-safe initial state: assume English. On mount we read the cookie
  // and correct, avoiding hydration mismatch.
  const [active, setActive] = useState<LangCode>("EN");

  useEffect(() => {
    setActive(readActiveLang());

    // Inject the Google Translate Element script exactly once. It looks
    // for #google_translate_element below to render its (hidden) widget
    // and respects the googtrans cookie we set in setLanguage().
    if (document.getElementById("gj-google-translate")) return;
    /* eslint-disable @typescript-eslint/no-explicit-any */
    (window as any).googleTranslateElementInit = () => {
      const g = (window as any).google;
      if (!g?.translate?.TranslateElement) return;
      new g.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: "hi",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };
    /* eslint-enable @typescript-eslint/no-explicit-any */
    const s = document.createElement("script");
    s.id = "gj-google-translate";
    s.src =
      "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  // Hidden on phones (below sm).
  return (
    <>
      {/* Google Translate mount point. Kept in the DOM but hidden — the
          widget's UI is replaced by our own picker, and translation is
          driven by the googtrans cookie. */}
      <div id="google_translate_element" className="hidden" aria-hidden />

      {/* `translate="no"` + `notranslate` opt the picker out of Google
          Translate. Without it Google rewrites our "HI" chip label to
          "नमस्ते" (taking it as the English greeting) once the page is
          translated, which makes the active state confusing. */}
      <div
        className="fixed bottom-6 left-6 z-40 hidden sm:block notranslate"
        translate="no"
      >
        {open && (
          <div
            role="dialog"
            aria-label="Language picker"
            className="absolute bottom-16 left-0 w-56 rounded-2xl bg-white p-2 shadow-2xl shadow-black/15 ring-1 ring-brand-soft animate-fade-up"
          >
            <div className="px-3 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-muted">
              Translate page
            </div>
            <ul>
              {LANGUAGES.map((l) => {
                const selected = l.code === active;
                return (
                  <li key={l.code}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        if (l.code !== active) setLanguage(l.code);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                        selected
                          ? "bg-brand-mist text-brand-primary"
                          : "text-brand-ink hover:bg-brand-mist/60"
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                          selected
                            ? "bg-brand-primary text-white"
                            : "bg-brand-mist text-brand-primary"
                        }`}
                      >
                        {l.code}
                      </span>
                      <span className="flex-1 truncate">{l.label}</span>
                      {selected && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-brand-soft px-3 pt-2 pb-1 text-[10px] text-brand-muted">
              Translated by Google
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Translate page"
          aria-expanded={open}
          className="group inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-brand-ink shadow-xl shadow-black/10 ring-1 ring-brand-soft transition hover:bg-brand-primary hover:text-white"
        >
          <GlobeIcon className="h-5 w-5 text-brand-primary transition group-hover:text-white" />
          <span className="font-bold tracking-tight">{active}</span>
        </button>
      </div>
    </>
  );
}

/**
 * GuruJal Assistant — an AI chat that answers visitors' questions from
 * the website's own pages.
 *
 * Questions go to /api/chat, which answers with Claude Haiku using the
 * site's page text (public/search-index.json, refreshed with
 * `npm run search:index`) and streams the reply back. When the AI isn't
 * available (not set up, monthly limit reached, a visitor asking very
 * fast) the API returns matching pages instead, shown as links.
 *
 * The conversation is kept for the browser tab (sessionStorage), so it
 * survives moving between pages.
 */
type ChatSource = { route: string; title: string; snippet?: string };

type ChatEntry = {
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
  /** Set when the API answered with page search instead of the AI. */
  fallback?: string;
  pending?: boolean;
};

const STORAGE_KEY = "gj-assistant-chat";

const SUGGESTIONS = [
  "What does GuruJal do?",
  "How can I support a pond?",
  "Can I volunteer or intern with you?",
  "Which events are coming up?",
];

const FALLBACK_TEXT: Record<string, string> = {
  "too-fast":
    "You've asked a lot in a short time, so please wait a few minutes before asking again. Meanwhile, these pages may help:",
  default: "I can't answer questions right now, but these pages may help:",
};
const NO_PAGES_TEXT =
  "I can't answer questions right now. Please reach the GuruJal team through the [Contact page](/contact).";

function loadChat(): ChatEntry[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as ChatEntry[]) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => !m.pending) : [];
  } catch {
    return [];
  }
}

function saveChat(chat: ChatEntry[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chat.slice(-30)));
  } catch {
    /* private mode or storage full — the chat just won't persist */
  }
}

function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadedRef = useRef(false);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Saved only after the stored chat was loaded (on first open), so an
  // unopened panel never wipes it.
  useEffect(() => {
    if (loadedRef.current && !busy) saveChat(chat);
  }, [chat, busy]);

  function toggle() {
    if (!loadedRef.current) {
      loadedRef.current = true;
      setChat(loadChat());
    }
    setOpen((v) => !v);
  }

  // Keep the newest message in view while an answer streams in.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const updateLast = (patch: (m: ChatEntry) => ChatEntry) =>
    setChat((c) => (c.length ? [...c.slice(0, -1), patch(c[c.length - 1])] : c));

  async function ask(text: string) {
    const question = text.trim().slice(0, 1000);
    if (!question || busy) return;
    setInput("");
    setBusy(true);
    const history = [...chat, { role: "user" as const, content: question }];
    setChat([...history, { role: "assistant", content: "", pending: true }]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history
            .filter((m) => m.content && !m.fallback)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if ((res.headers.get("content-type") || "").includes("application/json")) {
        const data = (await res.json()) as {
          fallback?: boolean;
          reason?: string;
          sources?: ChatSource[];
          error?: string;
        };
        const sources = data.sources ?? [];
        updateLast(() => ({
          role: "assistant",
          content: sources.length
            ? FALLBACK_TEXT[data.reason ?? ""] ?? FALLBACK_TEXT.default
            : NO_PAGES_TEXT,
          sources,
          fallback: data.reason ?? "error",
        }));
        return;
      }

      let sources: ChatSource[] = [];
      try {
        sources = JSON.parse(decodeURIComponent(res.headers.get("x-chat-sources") || "%5B%5D"));
      } catch {
        /* sources are optional */
      }
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response");
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        updateLast((m) => ({ ...m, content: m.content + chunk }));
      }
      updateLast((m) => ({ ...m, pending: false, sources }));
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      updateLast((m) => ({
        role: "assistant",
        content: m.content
          ? m.content + "\n\nSorry, the answer was cut off. Please try again."
          : "Sorry, I couldn't connect. Please check your internet connection and try again.",
        sources: m.sources,
      }));
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function clearChat() {
    abortRef.current?.abort();
    setBusy(false);
    setChat([]);
    inputRef.current?.focus();
  }

  return (
    <>
      {/* Mobile-only blurred backdrop; tapping it closes the panel. */}
      {open && (
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm animate-fade-up sm:hidden"
        />
      )}
      <div className="fixed bottom-6 right-6 z-40">
        {open && (
          <div
            role="dialog"
            aria-label="GuruJal Assistant"
            className="absolute bottom-20 right-0 flex max-h-[min(36rem,calc(100dvh-8rem))] w-[24rem] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/20 ring-1 ring-brand-soft animate-fade-up"
          >
            <div className="relative flex shrink-0 items-center gap-3 bg-gradient-to-br from-brand-primary via-brand-teal to-brand-accent p-4 text-white">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30 backdrop-blur">
                <GuruJalGlyph className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">GuruJal Assistant</div>
                <div className="text-[11px] text-white/80">
                  Ask anything about GuruJal and our work.
                </div>
              </div>
              {chat.length > 0 && (
                <button
                  type="button"
                  onClick={clearChat}
                  className="rounded-full px-2 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/20 hover:text-white"
                >
                  New chat
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-full p-1 text-white/85 transition hover:bg-white/20 hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div
              ref={scrollRef}
              aria-live="polite"
              className="min-h-[12rem] flex-1 space-y-3 overflow-y-auto p-4 [scrollbar-width:thin]"
            >
              {chat.length === 0 ? (
                <div>
                  <p className="text-sm leading-relaxed text-brand-muted">
                    Namaste! I can answer questions about GuruJal — our
                    pond and eco-restoration work, programmes, events,
                    and how you can volunteer, intern or support us. You
                    can ask in English or Hindi.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => ask(s)}
                        className="rounded-full bg-brand-mist px-3 py-1.5 text-left text-xs font-medium text-brand-primary ring-1 ring-brand-soft transition hover:bg-brand-primary hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                chat.map((m, i) => (
                  <ChatBubble key={i} entry={m} onNavigate={() => setOpen(false)} />
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="shrink-0 border-t border-brand-soft p-3"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={1000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      ask(input);
                    }
                  }}
                  placeholder="Ask a question…"
                  aria-label="Ask the GuruJal Assistant a question"
                  className="max-h-28 min-h-[2.5rem] flex-1 resize-none rounded-2xl border border-brand-soft bg-brand-mist/40 px-4 py-2.5 text-sm text-brand-ink placeholder:text-brand-muted focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Send"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white transition hover:bg-brand-teal-dark disabled:opacity-40"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </div>
              <p className="mt-1.5 px-1 text-[10px] leading-snug text-brand-muted">
                AI answers from our website and can make mistakes. Please
                check the linked pages.
              </p>
            </form>
          </div>
        )}

        {/* Trigger */}
        <button
          type="button"
          onClick={toggle}
          aria-label="Open GuruJal Assistant"
          aria-expanded={open}
          className="group relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-primary via-brand-teal to-brand-accent text-white shadow-xl shadow-brand-primary/30 transition hover:scale-105 hover:shadow-2xl"
        >
          {/* Soft pulse halo */}
          <span aria-hidden className="absolute inset-0 -z-10 animate-ping-slow rounded-full bg-brand-accent/40" />
          <GuruJalGlyph className="h-8 w-8 transition group-hover:rotate-12" />
          {/* Status dot */}
          <span aria-hidden className="absolute right-1 top-1 inline-flex h-3 w-3 items-center justify-center rounded-full bg-brand-green ring-2 ring-white" />
        </button>
      </div>
    </>
  );
}

function ChatBubble({ entry, onNavigate }: { entry: ChatEntry; onNavigate: () => void }) {
  if (entry.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-primary px-3.5 py-2 text-sm leading-relaxed text-white">
          {entry.content}
        </div>
      </div>
    );
  }
  // AI answers link pages inline; show a few related pages under them.
  // Search fallbacks list their pages with a snippet.
  const sources = entry.sources ?? [];
  return (
    <div className="flex justify-start">
      <div className="max-w-[92%] space-y-2">
        <div className="break-words rounded-2xl rounded-bl-md bg-brand-mist px-3.5 py-2.5 text-sm leading-relaxed text-brand-ink">
          {entry.pending && !entry.content ? (
            <span className="inline-flex gap-1 py-1" aria-label="Thinking">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-primary/60" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-primary/60 [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-primary/60 [animation-delay:300ms]" />
            </span>
          ) : (
            <ChatMarkdown text={entry.content} onNavigate={onNavigate} />
          )}
        </div>
        {entry.fallback && sources.length > 0 ? (
          <ul className="space-y-1">
            {sources.map((s) => (
              <SearchHit key={s.route} hit={s} onClick={onNavigate} />
            ))}
          </ul>
        ) : (
          !entry.pending &&
          sources.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-1">
              {sources.slice(0, 3).map((s) => (
                <a
                  key={s.route}
                  href={s.route}
                  onClick={onNavigate}
                  className="max-w-full truncate rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-brand-primary ring-1 ring-brand-soft transition hover:bg-brand-mist"
                >
                  {s.title} →
                </a>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

function SearchHit({
  hit,
  onClick,
}: {
  hit: ChatSource;
  onClick: () => void;
}) {
  return (
    <li>
      <a
        href={hit.route}
        onClick={onClick}
        className="group block rounded-lg bg-white px-3 py-2.5 ring-1 ring-brand-soft transition hover:bg-brand-mist"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-sm font-semibold text-brand-ink">
            {hit.title}
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="shrink-0 text-brand-muted transition group-hover:translate-x-0.5 group-hover:text-brand-primary"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </div>
        {hit.snippet && (
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-brand-muted">
            {hit.snippet}
          </p>
        )}
      </a>
    </li>
  );
}

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

/** GuruJal hand-and-droplet emblem, rendered in pure white via a CSS
 *  filter so it reads cleanly over the dark teal trigger / header. */
function GuruJalGlyph({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative UI chrome, not a content image
    <img
      src="/brand/gurujal-icon.png"
      alt=""
      aria-hidden
      className={className}
      // brightness(0) collapses every visible pixel to black; invert(1)
      // flips it to pure white. Transparent pixels stay transparent.
      style={{ filter: "brightness(0) invert(1)" }}
    />
  );
}
