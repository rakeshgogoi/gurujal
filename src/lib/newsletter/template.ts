/**
 * Newsletter email template — turns the text an editor types on
 * /admin/newsletter into a branded HTML email (plus a plain-text
 * version for mail apps that prefer it).
 *
 * Pure functions with no Node-only imports, so the admin page can
 * import this file too and show an exact preview of what will be sent.
 *
 * Body formatting the editor can use:
 *   - a blank line starts a new paragraph
 *   - **bold**, *italic* and ***bold italic***
 *   - a line containing only [[BUTTON]] places the "read the
 *     newsletter" button there (otherwise it goes after the body)
 *   - {{NAME}} becomes the reader's name from the contact list, or
 *     "Friend / Partner" when the list has no name for them
 *
 * Email clients ignore most modern CSS, so everything here is
 * table-based layout with inline styles — deliberately old-fashioned.
 */

export const SITE_URL = "https://www.gurujal.org";

export const SOCIAL_LINKS = [
  { name: "Facebook", href: "https://www.facebook.com/gurujal.gurugram/", icon: "facebook" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/gurujal", icon: "linkedin" },
  { name: "X (Twitter)", href: "https://x.com/GuruJalGurugram", icon: "x" },
  { name: "Instagram", href: "https://www.instagram.com/gurujal_/", icon: "instagram" },
] as const;

export const SIGNATURE = {
  signOff: "Warm Regards,",
  teamName: "Team GuruJal",
  title: "Communication Team",
  org: "GuruJal",
  web: "www.gurujal.org",
  addressLines: [
    "6/9, F-2, Block F, DLF Phase 1, Sector 26A,",
    "Gurugram, Haryana 122002",
  ],
};

export type NewsletterContent = {
  subject: string;
  /** Short line shown next to the subject in inbox lists. */
  preheader: string;
  body: string;
  buttonLabel: string;
  /** Absolute URL the button opens (normally the hosted PDF). */
  buttonUrl: string;
};

export const BUTTON_MARKER = "[[BUTTON]]";
export const NAME_MARKER = "{{NAME}}";
export const NAME_FALLBACK = "Friend / Partner";

/**
 * Words that show a "name" in the contact list is really an
 * organisation, a job title, a department or a place — e.g.
 * "Society for Urban Regeneration Gurgaon", "Secretary Haryana State
 * CSR Trust", "Dc Gurugram", "Dpmo Ambala Ii", "Rwa". Those people get
 * "Dear Friend / Partner," instead.
 */
const NOT_A_PERSON = new Set(
  (
    // organisations
    "society trust foundation university universities institute institution college school " +
    "academy centre center committee council authority department dept ministry board " +
    "corporation company co ltd limited pvt private llp inc group club association federation " +
    "ngo rwa csr alumni network initiative mission campaign project programme program cell " +
    "bank hospital clinic travels tours labs lab studio media enterprises industries agency " +
    "global international technology technologies tech solutions services software systems " +
    "consultancy consulting consultants residents welfare apartments apartment city sciences " +
    "science agriculture agricultural horticulture forestry education environment environmental " +
    "climate party nigam municipal panchayat govt government district region regional state " +
    "vidyalaya vishwavidyalaya vidyapeeth forum congress graphics parishad sangh samiti " +
    "udyog alumnus alternatives resort nature accounts plant member greens innovations " +
    "innovation partnership partners ventures safety " +
    // roles and generic mailboxes
    "admin administrator office officer secretary director manager management communications " +
    "contact info hr intern interns support sales marketing enquiry enquiries team desk " +
    "engineer executive principal commissioner " +
    // Haryana government role abbreviations seen in the list
    "dc adc ctm dfo xen eic acs cs mc kvk dpd dpmo dpmu iwrd ws bws jws yws jln hspcb " +
    // places and GuruJal itself
    "india haryana gurgaon gurugram faridabad ambala gurujal " +
    // connecting words that only appear in organisation names
    "the of and for"
  ).split(/\s+/)
);

/** Lower-case name particles that stay lower-case ("Ribeiro de Almeida"). */
const PARTICLES = new Set(["de", "da", "di", "do", "dos", "van", "von", "der", "al", "el", "bin", "bint"]);

/**
 * Tidy a first + last name from the contact list for a greeting.
 * Returns "" (→ "Dear Friend / Partner,") when there is no usable
 * personal name: empty, one letter, or it looks like an organisation,
 * role or place (see NOT_A_PERSON; also "&", "@", digits inside a
 * word, a run of capitals like "NICMoh" / "IIT", or more than seven
 * words).
 *
 * Otherwise it keeps the person and tidies around them: drops
 * {garbled text} and [tags] / (notes), anything after a "/" ("Tarun
 * Sharma/Corp/CSR"), trailing numbers ("Ashish Srivastava2"), adds the
 * missing space in "Dr.Vikarm", and capitalises all-lower-case words.
 */
export function cleanName(first: string, last = ""): string {
  let name = `${first} ${last}`
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\{[^}]*\}?|\[[^\]]*\]?|\([^)]*\)?/g, " ")
    .split("/")[0]
    // "Munish Sharma - DSV", "Sameera Satija- Crockey Bank" → the name part
    .replace(/\s*-\s+.*$/, "")
    // trailing credentials / tags: "Aashika Jain IAS", "Alex Ellis CMG"
    .replace(/(\s+\p{Lu}{2,5})+\s*$/u, "")
    .replace(/(\p{L})\d+\b/gu, "$1")
    .replace(/\s\d+(?=\s|$)/g, " ")
    .replace(/[*<>\\{}]/g, "")
    .replace(/\.(?=\p{L}{2})/gu, ". ")
    .replace(/[\s,'.-]*-[\s-]*$/, "")
    .replace(/['’,-]+$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  if (/[&@\d;:]/.test(name) || /\p{Lu}{3}/u.test(name)) return "";
  if (name.replace(/[^\p{L}]/gu, "").length < 2) return "";
  const words = name.split(" ");
  if (words.length > 7) return "";
  if (words.some((w) => NOT_A_PERSON.has(w.toLowerCase().replace(/[.,'-]/g, "")))) return "";
  name = words
    .map((w, i) =>
      w === w.toLowerCase() && !(i > 0 && PARTICLES.has(w))
        ? w.charAt(0).toUpperCase() + w.slice(1)
        : w
    )
    .join(" ");
  return name;
}

/** The July–October 2026 edition, pre-filled on the admin page. */
export const DEFAULT_CONTENT: NewsletterContent = {
  subject:
    "GuruJal Newsletter | Water Conservation Across Villages and Cities, in Action and in Dialogue",
  preheader:
    "The July–October 2026 edition of GuruJal's Gazette is here.",
  body: `Dear ${NAME_MARKER},

Water security is not built through isolated interventions. It takes communities, institutions, partnerships and collective action to restore our natural ecosystems and build a more water-secure future.

At GuruJal, we continue to work towards this vision by connecting water conservation, ecological restoration, community ownership and citizen engagement. This edition of **GuruJal's Gazette** captures some of these efforts and the people making them possible.

From ***supporting traditional water storage structures and drinking water awareness in remote water stressed villages of Haryana***, to restoring urban ponds across Gurugram, to engaging communities and corporate volunteers in plantation and nursery development, the quarter has been about translating shared responsibility into action.

This edition also brings highlights from **Urban Adda 2026**, the launch of our Water Citizens' Council, our water awareness initiatives at BML Munjal University and RITES, **new knowledge publications**, reflecting the power of local ownership in sustaining ecological restoration.

**Read the recent 2026 edition of GuruJal's Gazette:**

${BUTTON_MARKER}

Every restored pond, every engaged citizen and every community-led effort brings us a step closer to a water-secure future.`,
  buttonLabel: "Read GuruJal's Gazette (PDF)",
  buttonUrl: `${SITE_URL}/uploads/2026/12/GuruJal-Gazette-July-October-2026.pdf`,
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escape, then apply the tiny **bold** / *italic* syntax. */
function inlineHtml(s: string): string {
  return escapeHtml(s)
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function stripMarks(s: string): string {
  return s.replace(/\*{1,3}(.+?)\*{1,3}/g, "$1");
}

function splitParagraphs(body: string): string[] {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const FONT = "Arial, Helvetica, sans-serif";
const INK = "#1d3a45";
const MUTED = "#6b7c85";
const TEAL = "#1f8a99";
const ORANGE = "#f59e2e";

function buttonHtml(label: string, url: string): string {
  const u = escapeHtml(url);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px 0;"><tr><td style="border-radius:999px;background:${ORANGE};">
<a href="${u}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

function signatureHtml(siteUrl: string): string {
  const s = SIGNATURE;
  const icons = SOCIAL_LINKS.map(
    (l) =>
      `<a href="${l.href}" target="_blank" style="text-decoration:none;display:inline-block;margin-right:6px;"><img src="${siteUrl}/brand/email/${l.icon}.png" width="26" height="26" alt="${escapeHtml(l.name)}" style="display:block;border:0;width:26px;height:26px;"></a>`
  ).join("");
  return `<p style="margin:0 0 4px 0;font-family:${FONT};font-size:15px;line-height:1.6;color:${INK};">${s.signOff}<br><strong>${s.teamName}</strong></p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;"><tr>
<td valign="middle" style="padding-right:14px;"><a href="${siteUrl}" target="_blank"><img src="${siteUrl}/brand/gurujal-logo.png" width="130" alt="GuruJal" style="display:block;border:0;width:130px;height:auto;"></a></td>
<td valign="middle" style="border-left:2px solid #d7eef2;padding-left:14px;font-family:${FONT};">
<div style="font-size:16px;font-weight:bold;color:${INK};">${s.title}</div>
<div style="font-size:13px;color:${INK};margin-bottom:8px;">${s.org}</div>
<div style="font-size:13px;color:${MUTED};line-height:1.5;">Web: <a href="${siteUrl}" target="_blank" style="color:${TEAL};">${s.web}</a><br>${s.addressLines.map(escapeHtml).join("<br>")}</div>
<div style="margin-top:10px;">${icons}</div>
</td></tr></table>`;
}

function personalise(body: string, name?: string): string {
  return body.split(NAME_MARKER).join(cleanName(name ?? "") || NAME_FALLBACK);
}

type RenderOpts = {
  unsubscribeUrl: string;
  siteUrl?: string;
  name?: string;
  /** Where the button really links (a click-counting link); default the PDF. */
  buttonHref?: string;
  /** A 1×1 image that counts the open; none in previews and tests. */
  openPixelUrl?: string;
};

export function renderNewsletterHtml(
  content: NewsletterContent,
  opts: RenderOpts
): string {
  const siteUrl = opts.siteUrl ?? SITE_URL;
  const paras = splitParagraphs(personalise(content.body, opts.name));
  let buttonPlaced = false;
  const bodyHtml = paras
    .map((p) => {
      if (p === BUTTON_MARKER) {
        buttonPlaced = true;
        return buttonHtml(content.buttonLabel, opts.buttonHref || content.buttonUrl);
      }
      const lines = p.split("\n").map(inlineHtml).join("<br>");
      return `<p style="margin:0 0 16px 0;font-family:${FONT};font-size:15px;line-height:1.65;color:${INK};">${lines}</p>`;
    })
    .join("\n");
  const trailingButton =
    !buttonPlaced && content.buttonUrl
      ? buttonHtml(content.buttonLabel, opts.buttonHref || content.buttonUrl)
      : "";
  const pixel = opts.openPixelUrl
    ? `<img src="${escapeHtml(opts.openPixelUrl)}" width="1" height="1" alt="" style="display:block;border:0;width:1px;height:1px;">`
    : "";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(content.subject)}</title></head>
<body style="margin:0;padding:0;background:#eef7f9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef7f9;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background:#ffffff;border-radius:14px;">
<tr><td style="height:6px;background:${TEAL};border-radius:14px 14px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:30px 32px 8px 32px;">
${bodyHtml}
${trailingButton}
${signatureHtml(siteUrl)}
</td></tr>
<tr><td style="padding:26px 32px 28px 32px;">
<p style="margin:0;border-top:1px solid #e3eef1;padding-top:16px;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED};">You are receiving this email because you have been in touch with GuruJal or taken part in our work.<br>
<a href="${escapeHtml(opts.unsubscribeUrl)}" target="_blank" style="color:${MUTED};text-decoration:underline;">Unsubscribe</a> from GuruJal newsletters.</p>
</td></tr>
</table></td></tr></table>
${pixel}
</body></html>`;
}

export function renderNewsletterText(
  content: NewsletterContent,
  opts: RenderOpts
): string {
  const siteUrl = opts.siteUrl ?? SITE_URL;
  const s = SIGNATURE;
  let buttonPlaced = false;
  const body = splitParagraphs(personalise(content.body, opts.name))
    .map((p) => {
      if (p === BUTTON_MARKER) {
        buttonPlaced = true;
        return `${content.buttonLabel}: ${content.buttonUrl}`;
      }
      return stripMarks(p);
    })
    .join("\n\n");
  const trailing =
    !buttonPlaced && content.buttonUrl
      ? `\n\n${content.buttonLabel}: ${content.buttonUrl}`
      : "";
  return `${body}${trailing}

${s.signOff}
${s.teamName}

${s.title}
${s.org}
Web: ${siteUrl}
${s.addressLines.join("\n")}

${SOCIAL_LINKS.map((l) => `${l.name}: ${l.href}`).join("\n")}

---
Unsubscribe from GuruJal newsletters: ${opts.unsubscribeUrl}
`;
}
