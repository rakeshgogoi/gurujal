/**
 * Open positions — full-time roles first, then internships, each with
 * "View JD" (the PDF, opens in a new tab) and "Apply" (that role's
 * Google Form) links.
 *
 * Full-time JDs live in the careers team's shared Drive folder
 * (owner career@gurujal.org, shared "anyone with the link"), so edits
 * there show up here without a site change.
 */

const DEFAULT_APPLY_FORM = "https://forms.gle/obmREQzpeTe3dirg9";

const drivePdf = (id: string) => `https://drive.google.com/file/d/${id}/view`;

type Tone = "teal" | "green" | "orange";

const positions: {
  title: string;
  tags: string[];
  blurb: string;
  jd: string;
  apply?: string;
  tone: Tone;
}[] = [
  // ---- Full-time ----
  {
    title: "Senior Associate (Technical)",
    tags: ["Technical", "Full-time", "Gurugram", "5–8 Years"],
    blurb:
      "Take end-to-end responsibility for the design, planning, execution, compliance and reporting of civil engineering projects — structural drawings and rebar detailing, BOQs and quantity surveying, wastewater treatment plant planning, and site surveys with Total Station and Auto Level.",
    jd: drivePdf("1PLyqSzA_qqa2nxcxRTl5j1EWcjYTjgFP"),
    apply: "https://forms.gle/obmREQzpeTe3dirg9",
    tone: "teal",
  },
  {
    title: "Project Manager (Technical)",
    tags: ["Technical", "Full-time", "Gurugram", "8–15 Years"],
    blurb:
      "Lead water and ecological infrastructure projects — pond rejuvenation, rainwater harvesting and recharge, wastewater treatment, stormwater management and green belts — from site assessment and design through construction, commissioning and handover, owning scope, timelines, budgets and quality.",
    jd: drivePdf("1nZE59ufKIVkN7K3NJSvLzmU7cso9qIeL"),
    apply: "https://forms.gle/UYpv4Enmnx8TDXUeA",
    tone: "orange",
  },
  {
    title: "Community Associate",
    tags: ["Community", "Full-time", "Gurugram + field travel", "2–5 Years"],
    blurb:
      "Be GuruJal's day-to-day point of contact for communities at project sites — working with residents, Gram Panchayats, schools, RWAs and volunteers to run awareness sessions and field activities, carry community feedback to our teams, and help people care for restored ponds and green spaces.",
    jd: drivePdf("1Bl6ghFptmlG856Qx0IFbmBxgQKnJUdMT"),
    apply: "https://forms.gle/7overc9TWViBtrXQ9",
    tone: "green",
  },
  {
    title: "Governance Associate",
    tags: ["Policy", "Full-time", "Gurugram", "2–4 Years"],
    blurb:
      "Strengthen GuruJal's work with government — liaising with departments, drafting official communication and policy briefs, tracking water and climate policy, managing compliance and reporting for government projects, and leading proposals for grants, tenders and RFPs.",
    jd: drivePdf("1DZdqdkbdve3ZRWyqMrdBUJNalAnv_Tce"),
    apply: "https://forms.gle/izX4DxcHUCe3gv1i8",
    tone: "teal",
  },
  {
    title: "HR & Accounts Executive",
    tags: ["Operations", "Full-time", "Gurugram", "2–5 Years"],
    blurb:
      "Support HR, accounts and administration — recruitment and onboarding, employee records and payroll, day-to-day accounting, vendor payments and reconciliation, statutory compliance (PF, ESI, TDS, GST), audits and CSR reporting, and smooth office operations.",
    jd: drivePdf("1BmutA03-T5XE1o2ww-D8hm5WXoeR8OmS"),
    apply: "https://forms.gle/7overc9TWViBtrXQ9",
    tone: "orange",
  },
  // ---- Internships ----
  {
    title: "Civil and Structural Design Engineer Intern",
    tags: ["Internship", "Gurugram", "Diploma / B.Tech / M.Tech"],
    blurb:
      "Support real-time projects focused on water conservation, ecosystem restoration and infrastructure development — with hands-on exposure to engineering practices and meaningful environmental impact.",
    jd: "/uploads/2024/08/Civil-and-Structural-Design-Engineer-Intern.pdf",
    tone: "teal",
  },
  {
    title: "Architect Intern",
    tags: ["Internship", "Gurugram", "B.Arch / M.Arch"],
    blurb:
      "Contribute to designing sustainable and water-sensitive infrastructure that integrates ecology with built environments — supporting climate-resilient, community-focused solutions for long-term impact.",
    jd: "/uploads/2024/08/Architect-Intern.pdf",
    tone: "green",
  },
];

const toneTag: Record<Tone, string> = {
  teal: "bg-brand-teal/10 text-brand-teal-dark",
  green: "bg-brand-green/10 text-brand-green-dark",
  orange: "bg-brand-orange/10 text-brand-orange-dark",
};

function PdfIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function Arrow() {
  return (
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
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export function OpenPositions() {
  return (
    <section id="positions" className="bg-brand-mist scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-teal">
            Open Roles
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-brand-ink sm:text-4xl">
            Find your seat at the table
          </h2>
          <p className="mt-5 text-base leading-relaxed text-brand-muted sm:text-lg">
            All open positions are based in Gurugram. Click any role to
            view the full job description, then apply through the linked
            form.
          </p>
        </div>

        <ul className="mx-auto mt-12 grid max-w-5xl gap-5">
          {positions.map((p) => (
            <li
              key={p.title}
              className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-brand-soft/80 transition hover:shadow-md sm:p-8 lg:flex-row lg:items-start lg:justify-between"
            >
              <div className="flex-1">
                <ul className="flex flex-wrap gap-2">
                  {p.tags.map((t) => (
                    <li
                      key={t}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${toneTag[p.tone]}`}
                    >
                      {t}
                    </li>
                  ))}
                </ul>
                <h3 className="mt-4 text-xl font-semibold text-brand-ink sm:text-2xl">
                  {p.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
                  {p.blurb}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:flex-col lg:items-stretch">
                <a
                  href={p.jd}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-soft bg-white px-5 py-2.5 text-sm font-semibold text-brand-primary transition hover:border-brand-accent hover:text-brand-accent-dark"
                >
                  <PdfIcon />
                  View JD
                </a>
                <a
                  href={p.apply ?? DEFAULT_APPLY_FORM}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-primary-dark"
                >
                  Apply
                  <Arrow />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
