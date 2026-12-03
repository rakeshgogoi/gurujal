import { Fragment, type ReactNode } from "react";

/**
 * Renders the small slice of Markdown the chatbot is told to use:
 * paragraphs, "- " bullet lists, **bold** and [links](/page). Builds
 * React elements (never raw HTML), and only links to this site,
 * gurujal.org, email or phone; any other link shows as plain text.
 */
export function ChatMarkdown({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={blocks.length}>{inline(para.join(" "), onNavigate)}</p>
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="list-disc space-y-1 pl-5">
          {list.map((item, i) => (
            <li key={i}>{inline(item, onNavigate)}</li>
          ))}
        </ul>
      );
      list = [];
    }
  };

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      flushPara();
      list.push(bullet[1]);
    } else if (!line) {
      flushPara();
      flushList();
    } else {
      flushList();
      // Headings aren't wanted in a small chat bubble; show as bold text.
      const heading = line.match(/^#{1,6}\s+(.*)$/);
      para.push(heading ? `**${heading[1]}**` : line);
    }
  }
  flushPara();
  flushList();

  return <div className="space-y-2">{blocks}</div>;
}

function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)/.test(h)) return h;
  if (/^https:\/\/(www\.)?gurujal\.org(\/|$)/i.test(h)) return h;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return h;
  if (/^tel:\+?[\d\s-]+$/i.test(h)) return h;
  return null;
}

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;

function inline(text: string, onNavigate?: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    if (m[1] !== undefined) {
      const href = safeHref(m[2]);
      out.push(
        href ? (
          <a
            key={at}
            href={href}
            onClick={onNavigate}
            className="font-semibold text-brand-primary underline decoration-brand-primary/30 underline-offset-2 hover:decoration-brand-primary"
          >
            {m[1]}
          </a>
        ) : (
          <Fragment key={at}>{m[1]}</Fragment>
        )
      );
    } else {
      out.push(
        <strong key={at} className="font-semibold text-brand-ink">
          {m[3]}
        </strong>
      );
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
