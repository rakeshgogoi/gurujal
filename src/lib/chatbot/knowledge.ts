/**
 * What the GuruJal chatbot knows: the text of the website's own pages,
 * from public/search-index.json (refresh it with `npm run search:index`
 * after content changes).
 *
 * The home, about and contact pages go into the system prompt on every
 * question (and are cached by the API, so they cost a tenth after the
 * first use). For each question, the few pages that best match it are
 * added alongside.
 */
import index from "../../../public/search-index.json";
import { createSiteSearch, type IndexedDoc, type SearchHitDoc } from "../site-search";

const docs = (index as { docs: IndexedDoc[] }).docs;
const search = createSiteSearch(docs);

/** Pages always given to the model. */
const CORE_ROUTES = ["/", "/about", "/contact"];

/** Never shown to the bot: legal boilerplate adds noise, not answers. */
const SKIP_ROUTES = new Set(["/privacy-policy", "/terms-and-conditions"]);

function formatDoc(d: IndexedDoc): string {
  const headings = d.headings.length ? `\nSections: ${d.headings.join(" | ")}` : "";
  const title = [d.name, d.title].filter(Boolean).join(": ").replace(/"/g, "'");
  return `<page url="${d.route}" title="${title}">${headings}\n${d.body}\n</page>`;
}

export const CORE_PAGES_TEXT = docs
  .filter((d) => CORE_ROUTES.includes(d.route))
  .map(formatDoc)
  .join("\n\n");

/** Every page's address and title, so the bot can point to any page. */
export const SITE_MAP_TEXT = docs
  .filter((d) => !SKIP_ROUTES.has(d.route))
  .map((d) => `- ${d.route} — ${d.name && d.name !== d.title ? `${d.name}: ` : ""}${d.title}`)
  .join("\n");

/**
 * The pages that best match the conversation. Uses the last two
 * visitor messages so a follow-up ("where is it?") still finds the
 * page the previous question was about.
 */
export function findRelevantPages(userMessages: string[], limit = 4): SearchHitDoc[] {
  const recent = userMessages.slice(-2);
  const latest = recent[recent.length - 1] ?? "";
  const seen = new Set<string>(CORE_ROUTES);
  const out: SearchHitDoc[] = [];
  const add = (q: string, max: number) => {
    for (const hit of search.search(q, limit + 3)) {
      if (out.length >= max) break;
      if (seen.has(hit.route) || SKIP_ROUTES.has(hit.route)) continue;
      seen.add(hit.route);
      out.push(hit);
    }
  };
  // Best matches for the new question, then for the conversation so
  // far (which carries the topic of a short follow-up), then fill up.
  add(latest, Math.ceil(limit / 2));
  add(recent.join(" "), limit);
  add(latest, limit);
  return out;
}

export function formatPages(pages: IndexedDoc[]): string {
  return pages.map(formatDoc).join("\n\n");
}

/** Plain search hits, for when the AI is unavailable. */
export function searchOnly(query: string, limit = 4): SearchHitDoc[] {
  return search.search(query, limit + 2).filter((h) => !SKIP_ROUTES.has(h.route)).slice(0, limit);
}
