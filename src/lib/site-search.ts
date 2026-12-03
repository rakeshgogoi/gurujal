/**
 * Full-text search over the site index (public/search-index.json,
 * built by `npm run search:index`). Shared by the floating assistant in
 * the browser and the chatbot API on the server, so both rank pages
 * the same way.
 */
import MiniSearch, { type SearchResult } from "minisearch";

/** Shape of each doc in public/search-index.json. */
export type IndexedDoc = {
  route: string;
  /** The page's main heading (h1). */
  title: string;
  /** Short page name from the browser-tab title, e.g. "Support a Pond". */
  name?: string;
  headings: string[];
  body: string;
};

type IndexedDocFlat = {
  id: number;
  route: string;
  title: string;
  headings: string;
  body: string;
  keywords: string;
};

export type SearchHitDoc = IndexedDoc & { score: number; terms: string[] };

/**
 * Words a visitor might type that a page never literally says, so
 * "donate" still finds Support a pond.
 */
export const ROUTE_KEYWORDS: Record<string, string> = {
  "/support-a-pond": "donate adopt fund pond restoration give csr sponsor",
  "/career": "work hiring jobs apply vacancy",
  "/internship": "intern internship students college",
  "/volunteer": "volunteership college students tracks green champion water ambassador",
  "/contact": "email phone reach get in touch partner collaborate address office",
  "/about": "mission vision story founded",
  "/team": "people leadership trustees founder",
  "/solutions": "services programs",
  "/eco-restoration": "forest aravalli landscape trees",
  "/water-proofing": "rainwater harvesting buildings recharge",
  "/connect-the-drop": "behaviour change conservation school",
  "/we-for-water": "youth training green economy",
  "/esg-advisory": "corporate companies sustainability csr",
  "/events": "urban adda symposium conference upcoming past",
  "/reports-and-publications": "annual report research papers downloads",
  "/blog": "news articles stories",
  "/bhondsi-pond": "pond ponds talab johad lake तालाब",
  "/chandla-dungarwas-pond": "pond ponds talab johad lake तालाब",
  "/mojabad-pond": "pond ponds talab johad lake maujabad तालाब",
  "/mankrola-pond": "pond ponds talab johad lake तालाब",
  "/triveni-pond": "pond ponds talab johad lake तालाब",
};

// Conversational filler that should not influence ranking: visitors
// type "I am looking for…" / "tell me about…", and every one of those
// words would otherwise need to appear on the destination page.
const STOPWORDS = new Set([
  "a", "about", "after", "again", "all", "am", "an", "and", "any",
  "anyone", "are", "as", "ask", "at", "be", "been", "before",
  "being", "between", "both", "but", "by", "can", "could", "did",
  "do", "does", "doing", "done", "each", "few", "find", "for",
  "from", "get", "give", "go", "going", "got", "had", "has", "have",
  "he", "help", "her", "here", "hers", "herself", "him", "himself",
  "his", "how", "i", "id", "if", "ill", "im", "in", "info",
  "information", "interested", "into", "is", "it", "its", "itself",
  "ive", "just", "kindly", "know", "let", "like", "look", "looking",
  "make", "many", "may", "me", "might", "more", "most", "much",
  "must", "my", "myself", "need", "needed", "needs", "no", "not",
  "now", "of", "off", "on", "once", "only", "or", "other", "our",
  "ours", "ourselves", "out", "over", "own", "page", "pages",
  "please", "really", "regarding", "same", "see", "seeking", "she",
  "should", "site", "so", "some", "someone", "something", "such",
  "tell", "thank", "thanks", "that", "the", "their", "theirs",
  "them", "themselves", "then", "there", "these", "they", "this",
  "those", "through", "to", "too", "under", "until", "up", "us",
  "use", "very", "want", "was", "way", "we", "well", "were",
  "what", "when", "where", "which", "while", "who", "whom", "why",
  "will", "with", "would", "yes", "you", "your", "yours",
  "yourself", "yourselves",
]);

const processTerm = (term: string) => {
  const t = term.toLowerCase();
  return STOPWORDS.has(t) ? null : t;
};

export type SiteSearch = {
  /** Strict (AND) first, then OR so natural questions still match. */
  search: (query: string, limit?: number) => SearchHitDoc[];
};

export function createSiteSearch(docs: IndexedDoc[]): SiteSearch {
  const ms = new MiniSearch<IndexedDocFlat>({
    fields: ["title", "keywords", "headings", "body"],
    storeFields: ["id"],
    processTerm,
    searchOptions: {
      boost: { title: 4, keywords: 3, headings: 2 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: "AND",
      processTerm,
    },
  });
  ms.addAll(
    docs.map((d, i) => ({
      id: i,
      route: d.route,
      title: d.title,
      headings: d.headings.join(" "),
      body: d.body,
      keywords: `${d.name ?? ""} ${ROUTE_KEYWORDS[d.route] ?? ""}`,
    }))
  );

  return {
    search(query, limit = 6) {
      const q = query.trim();
      if (!q) return [];
      let raw: SearchResult[] = ms.search(q);
      if (raw.length === 0) raw = ms.search(q, { combineWith: "OR" });
      return raw.slice(0, limit).map((r) => ({
        ...docs[r.id as number],
        score: r.score,
        terms: r.terms || [],
      }));
    },
  };
}

/** A ~160-char snippet centred on the earliest matching term. */
export function buildSnippet(body: string, terms: string[], max = 160): string {
  if (!body) return "";
  const lower = body.toLowerCase();
  let earliest = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t.toLowerCase());
    if (idx >= 0 && (earliest < 0 || idx < earliest)) earliest = idx;
  }
  if (earliest < 0) return body.slice(0, max) + (body.length > max ? "…" : "");
  const start = Math.max(0, earliest - 40);
  const end = Math.min(body.length, start + max);
  let s = body.slice(start, end);
  if (start > 0) s = "…" + s;
  if (end < body.length) s = s + "…";
  return s;
}
