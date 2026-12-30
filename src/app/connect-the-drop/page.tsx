import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SolutionHero } from "@/components/solution-detail/hero";
import { ConnectTheDropSectionNav } from "@/components/solution-detail/section-navs";
import { SolutionImpactStats } from "@/components/solution-detail/impact-stats";
import { SolutionClosingCta } from "@/components/solution-detail/closing-cta";

export const metadata: Metadata = {
  title: "Connect the Drop — Connecting People, Transforming Knowledge into Action",
  description:
    "Community mobilisation, employee volunteering, citizen-led initiatives and environmental learning that bring people together to protect water and nature.",
};

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function SectionIntro({
  eyebrow,
  heading,
  children,
}: {
  eyebrow: string;
  heading: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-teal">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-brand-ink sm:text-4xl">
        {heading}
      </h2>
      {children && (
        <div className="mt-6 space-y-4 text-base leading-relaxed text-brand-muted sm:text-lg">
          {children}
        </div>
      )}
    </div>
  );
}

type Item = { title: string; body: string; emoji: string };

function ItemCards({ items, cols = 3 }: { items: Item[]; cols?: 2 | 3 | 4 }) {
  const grid =
    cols === 2
      ? "sm:grid-cols-2"
      : cols === 4
        ? "sm:grid-cols-2 lg:grid-cols-4"
        : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <ul className={`mt-12 grid gap-6 ${grid}`}>
      {items.map((it) => (
        <li
          key={it.title}
          className="flex flex-col rounded-3xl bg-white p-7 shadow-sm ring-1 ring-brand-soft/80"
        >
          <span
            aria-hidden
            className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-teal/15 text-2xl ring-1 ring-brand-teal/30"
          >
            {it.emoji}
          </span>
          <h3 className="text-lg font-semibold leading-snug text-brand-ink">
            {it.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-brand-muted">
            {it.body}
          </p>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function IntroBlock() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-3xl space-y-5 px-6 py-16 text-center text-base leading-relaxed text-brand-muted sm:text-lg lg:py-20">
        <p className="text-xl font-medium leading-relaxed text-brand-ink sm:text-2xl">
          Environmental conservation begins with people.
        </p>
        <p>
          Through Connect the Drop, GuruJal brings communities, students,
          institutions, corporate employees and citizens together to build
          awareness, strengthen environmental responsibility and translate
          knowledge into meaningful action.
        </p>
        <p>
          From community dialogues and hands-on volunteering to
          environmental campaigns and experiential learning, we create
          opportunities for people to reconnect with water, nature and
          their role in protecting shared natural resources.
        </p>
      </div>
    </section>
  );
}

const JOURNEY = [
  { n: "01", title: "Sensitise", sub: "Build awareness" },
  { n: "02", title: "Educate", sub: "Build knowledge" },
  { n: "03", title: "Engage", sub: "Enable action" },
  { n: "04", title: "Empower", sub: "Build ownership" },
];

function WhyBlock() {
  return (
    <section id="why" className="bg-brand-mist scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Why Connect the Drop?"
          heading={
            <>
              Conservation begins with a{" "}
              <span className="text-brand-teal-dark">change in behaviour</span>
            </>
          }
        >
          <p>
            Environmental challenges cannot be addressed through
            infrastructure and technology alone. Long-term sustainability
            requires informed individuals, responsible behaviour and active
            community participation.
          </p>
          <p>
            At GuruJal, we believe that restoring a water body is only the
            beginning. Its long-term sustainability depends on the people
            who live around it, interact with it and take responsibility for
            its protection.
          </p>
          <p>
            Through Connect the Drop, we bridge the gap between
            environmental knowledge and everyday action, encouraging people
            to become active contributors rather than passive beneficiaries.
          </p>
        </SectionIntro>

        <div className="mx-auto mt-14 max-w-5xl rounded-3xl bg-brand-deep px-6 py-10 text-white sm:px-10">
          <ol className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {JOURNEY.map((s, i) => (
              <li key={s.n} className="relative flex flex-col items-center text-center">
                {i < JOURNEY.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-[calc(50%+3rem)] top-9 hidden h-0.5 w-[calc(100%-6rem)] bg-brand-teal-bright/60 sm:block"
                  />
                )}
                <span className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-brand-soft text-2xl font-bold text-brand-primary ring-2 ring-brand-teal-bright">
                  {s.n}
                </span>
                <span className="mt-4 text-lg font-semibold">{s.title}</span>
                <span className="text-sm text-white/75">{s.sub}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-center text-base font-semibold text-brand-teal-bright">
            From awareness to sustained behavioural change
          </p>
        </div>
      </div>
    </section>
  );
}

const PATHWAYS = [
  {
    href: "#community",
    emoji: "🤝",
    title: "Community Mobilisation",
    body: "Strengthening local participation and ownership of natural resources.",
  },
  {
    href: "#volunteering",
    emoji: "🧤",
    title: "Employee Volunteering",
    body: "Connecting organisations and employees with meaningful environmental action.",
  },
  {
    href: "#citizen-led",
    emoji: "🌱",
    title: "Citizen-Led Initiatives",
    body: "Making environmental responsibility a part of everyday life.",
  },
  {
    href: "#learning",
    emoji: "📚",
    title: "Awareness & Capacity Building",
    body: "Building environmental knowledge through interactive learning experiences.",
  },
];

function ApproachBlock() {
  return (
    <section id="approach" className="bg-white scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Our approach"
          heading={<>Different pathways. One shared purpose.</>}
        />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PATHWAYS.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                className="group flex h-full flex-col rounded-3xl bg-brand-mist p-7 ring-1 ring-brand-soft transition hover:-translate-y-1 hover:bg-white hover:shadow-xl"
              >
                <span
                  aria-hidden
                  className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl ring-1 ring-brand-teal/30"
                >
                  {p.emoji}
                </span>
                <h3 className="text-lg font-semibold leading-snug text-brand-ink">
                  {p.title}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-brand-muted">
                  {p.body}
                </p>
                <span className="mt-5 text-sm font-semibold text-brand-primary group-hover:text-brand-orange-dark">
                  Learn more ↓
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CommunityBlock() {
  return (
    <section id="community" className="bg-brand-mist scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-teal">
              Community Mobilisation
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-brand-ink sm:text-4xl">
              Building communities that care for their natural resources
            </h2>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-brand-muted sm:text-lg">
              <p>
                Community mobilisation is an integral part of GuruJal&apos;s
                project implementation. We work closely with local
                communities, Gram Panchayats, schools, youth and other
                stakeholders to understand their needs, encourage
                participation and strengthen their sense of ownership
                towards restored ecosystems.
              </p>
              <p>
                Our approach ensures that communities are not merely
                beneficiaries of restoration projects but active partners in
                their long-term sustainability.
              </p>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl">
            <Image
              src="/uploads/2025/06/charcha.jpg"
              alt="A Jal Pe Charcha community dialogue"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <ItemCards
          items={[
            {
              emoji: "💬",
              title: "Jal Pe Charcha",
              body: "Community dialogues that bring people together to discuss local water challenges, traditional knowledge, conservation practices and possible solutions. These conversations encourage collective decision-making and community-led action.",
            },
            {
              emoji: "🗣️",
              title: "Community Meetings",
              body: "Regular interactions with residents, local representatives and stakeholders to understand community needs, share project progress, address concerns and encourage participation in the management of restored water bodies.",
            },
            {
              emoji: "🫶",
              title: "Amrit Sewa Samooh",
              body: "Facilitating the formation of local community groups to encourage collective responsibility, environmental stewardship and long-term care of rejuvenated ponds and surrounding ecosystems.",
            },
            {
              emoji: "🧪",
              title: "Community Workshops",
              body: "Hands-on workshops on water quality testing, composting, waste management, rainwater harvesting, biodiversity and sustainable practices, equipping communities with practical knowledge and skills.",
            },
            {
              emoji: "🌳",
              title: "Community Plantation",
              body: "Engaging residents, children and local institutions in planting and nurturing native species, strengthening biodiversity while building a lasting connection between communities and their natural surroundings.",
            },
          ]}
        />
      </div>
    </section>
  );
}

const VOLUNTEER_ACTIVITIES = [
  "Native species plantation",
  "Nursery development",
  "Cleanliness and plogging drives",
  "Guided ecological walks",
  "Water quality testing",
  "Biodiversity exploration",
  "Community interactions",
  "Hands-on conservation activities",
];

function VolunteeringBlock() {
  return (
    <section id="volunteering" className="bg-white scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Employee Volunteer Programme (EVP)"
          heading={<>Beyond the workplace. Towards a shared purpose.</>}
        >
          <p>
            GuruJal&apos;s Employee Volunteer Programme provides
            organisations and their employees with opportunities to actively
            participate in water conservation and ecological restoration.
          </p>
          <p>
            Through immersive field experiences, employees gain a deeper
            understanding of environmental challenges, interact with local
            communities and contribute directly to conservation efforts.
            These engagements help build stronger connections between
            organisations, people and the environment.
          </p>
        </SectionIntro>

        <div className="mx-auto mt-12 max-w-4xl rounded-3xl bg-brand-mist p-8 ring-1 ring-brand-soft sm:p-10">
          <h3 className="text-center text-lg font-semibold text-brand-ink">
            Our volunteering experiences
          </h3>
          <ul className="mt-6 flex flex-wrap justify-center gap-3">
            {VOLUNTEER_ACTIVITIES.map((a) => (
              <li
                key={a}
                className="rounded-full bg-white px-4 py-2 text-sm font-medium text-brand-primary ring-1 ring-brand-teal/30"
              >
                {a}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-sm leading-relaxed text-brand-muted">
            Each engagement is designed around the ecological needs of the
            project site, ensuring that volunteering contributes to
            meaningful on-ground outcomes.
          </p>
        </div>
      </div>
    </section>
  );
}

const SEED_STEPS = [
  { emoji: "🌱", label: "Collect" },
  { emoji: "💧", label: "Wash" },
  { emoji: "☀️", label: "Dry" },
  { emoji: "📦", label: "Donate" },
];

function CitizenLedBlock() {
  return (
    <section id="citizen-led" className="bg-brand-mist scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Citizen-Led Initiatives"
          heading={<>Small everyday actions. Collective environmental impact.</>}
        >
          <p>
            Environmental responsibility extends beyond project sites.
            Through our seasonal and year-round initiatives, GuruJal
            encourages citizens to adopt sustainable practices and
            contribute to conservation through simple, accessible actions.
          </p>
          <p>
            Our campaigns transform everyday habits into opportunities for
            environmental action.
          </p>
        </SectionIntro>

        <article className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-brand-soft/80">
          <div className="p-8 sm:p-10">
            <p className="inline-flex rounded-full bg-brand-green/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand-green-dark">
              Monsoon season drive
            </p>
            <h3 className="mt-4 text-2xl font-semibold tracking-tight text-brand-ink sm:text-3xl">
              Seed Collection Drive
            </h3>
            <p className="mt-4 text-base leading-relaxed text-brand-muted">
              Every seed holds the possibility of new life. Through our Seed
              Collection Drive, we encourage citizens to collect, clean and
              contribute fruit seeds instead of discarding them. The
              collected seeds are used for nursery development, supporting
              plantation and ecological restoration efforts.
            </p>
          </div>
          <div className="bg-brand-deep px-8 py-8 text-white sm:px-10">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white/80">
              How to participate
            </p>
            <ol className="mt-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {SEED_STEPS.map((s, i) => (
                <li key={s.label} className="flex flex-col items-center text-center">
                  <span aria-hidden className="text-3xl">
                    {s.emoji}
                  </span>
                  <span className="mt-2 text-base font-medium">
                    {i + 1}. {s.label}
                  </span>
                </li>
              ))}
            </ol>
            <Link
              href="/contact"
              className="mt-7 flex w-full items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-primary transition hover:bg-brand-orange hover:text-white"
            >
              Contribute Your Seeds
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}

const AUDIENCES = [
  {
    emoji: "🎒",
    who: "Schools",
    title: "Nurturing Young Environmental Champions",
    body: "Building environmental awareness from an early age through interactive activities, experiments, storytelling and practical assignments.",
    areas:
      "Water conservation, water cycle, water footprint, waste segregation, composting, biodiversity and everyday sustainable habits.",
  },
  {
    emoji: "🎓",
    who: "Universities",
    title: "Empowering the Next Generation",
    body: "Engaging young adults in understanding environmental challenges, exploring solutions and developing a deeper sense of environmental responsibility.",
    areas:
      "Water security, climate change, virtual water footprint, nature-based solutions, water audits and sustainable development.",
  },
  {
    emoji: "🏢",
    who: "Corporates",
    title: "Building Environmentally Responsible Workplaces",
    body: "Sensitising employees to their individual and collective environmental footprint and encouraging sustainable practices at home and in the workplace.",
    areas:
      "Virtual water footprint, water quality, responsible consumption, workplace sustainability and water stewardship.",
  },
  {
    emoji: "🏘️",
    who: "Communities & RWAs",
    title: "Taking Learning into Everyday Life",
    body: "Supporting residents and community groups in adopting practical environmental solutions within their homes, neighbourhoods and shared spaces.",
    areas:
      "Rainwater harvesting, household water conservation, composting and responsible waste management.",
  },
];

function LearningBlock() {
  return (
    <section id="learning" className="bg-white scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Awareness & Capacity Building"
          heading={<>Learning for every age. Action for every individual.</>}
        >
          <p>
            At GuruJal, we believe that environmental education becomes
            meaningful when it connects with everyday life. Our learning
            sessions are designed to make complex environmental concepts
            simple, relatable and actionable through interactive
            discussions, demonstrations, activities and field-based
            experiences.
          </p>
          <p>
            We customise our sessions according to the audience,
            encouraging participants to understand environmental challenges
            and identify practical solutions within their own surroundings.
          </p>
        </SectionIntro>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2">
          {AUDIENCES.map((a) => (
            <li
              key={a.who}
              className="flex flex-col rounded-3xl bg-brand-mist p-7 ring-1 ring-brand-soft"
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl ring-1 ring-brand-teal/30"
                >
                  {a.emoji}
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-teal-dark">
                    {a.who}
                  </p>
                  <h3 className="text-lg font-semibold leading-snug text-brand-ink">
                    {a.title}
                  </h3>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-brand-muted">
                {a.body}
              </p>
              <div className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-brand-soft">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-muted">
                  Key learning areas
                </p>
                <p className="mt-1 text-sm leading-relaxed text-brand-ink">
                  {a.areas}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function OtherInitiativesBlock() {
  return (
    <section id="initiatives" className="bg-brand-mist scroll-mt-20">
      <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8 lg:py-24">
        <SectionIntro
          eyebrow="Other GuruJal initiatives"
          heading={<>Creating spaces for environmental conversations</>}
        >
          <p>
            Beyond structured workshops and community engagements, GuruJal
            creates platforms for citizens, experts and institutions to come
            together, exchange perspectives and explore environmental
            solutions.
          </p>
        </SectionIntro>
        <ItemCards
          cols={4}
          items={[
            {
              emoji: "🎬",
              title: "Climate Film Screenings",
              body: "Using visual storytelling to build environmental awareness, encourage reflection and initiate conversations around climate change, biodiversity and conservation.",
            },
            {
              emoji: "🎙️",
              title: "Dialogues & Convenings",
              body: "Bringing together diverse stakeholders to exchange knowledge, discuss emerging environmental challenges and explore collaborative solutions.",
            },
            {
              emoji: "💧",
              title: "Water Ambassador Programme",
              body: "Encouraging young individuals to become water-conscious citizens through water audits, experiential learning and conservation activities.",
            },
            {
              emoji: "🦋",
              title: "Connect with Nature",
              body: "Creating opportunities for people to observe, understand and appreciate local biodiversity and develop a stronger relationship with nature.",
            },
          ]}
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ConnectTheDropPage() {
  return (
    <>
      <SolutionHero
        eyebrow="Our Solutions · Rethink"
        headlineBefore="Connect the"
        headlineAccent="Drop"
        headlineAfter=""
        lead={
          <>
            <strong className="font-semibold text-white">
              Connecting People. Transforming Knowledge into Action.
            </strong>{" "}
            Every individual has the power to contribute to a water-secure
            and environmentally sustainable future.
          </>
        }
        primaryCta={{ label: "Get Involved", href: "#get-involved" }}
        secondaryCta={{ label: "Explore Our Impact", href: "#impact" }}
        backdrop="/uploads/2024/08/drops-scaled.jpg"
        iconSrc="/uploads/2026/05/logo-connect-the-drops.png"
        iconAlt="Connect the Drop"
        iconShape="square"
      />

      <ConnectTheDropSectionNav />

      <IntroBlock />
      <WhyBlock />
      <ApproachBlock />
      <CommunityBlock />
      <VolunteeringBlock />
      <CitizenLedBlock />
      <LearningBlock />
      <OtherInitiativesBlock />

      <SolutionImpactStats
        eyebrow="Our impact"
        heading={<>From talk to traction — across geographies</>}
        stats={[
          { value: "1,000+", label: "People Engaged" },
          { value: "100+", label: "Community Workshops" },
          { value: "2,000+", label: "Corporate Participants" },
          { value: "200+", label: "Interns & Volunteers" },
        ]}
      />

      <div id="get-involved" className="scroll-mt-20 bg-white pt-16 lg:pt-20">
        <SolutionClosingCta
          eyebrow="Get involved"
          heading={<>Bring Connect the Drop to your team, school or community</>}
          body={
            <>
              We run community engagements, employee volunteering, learning
              sessions and citizen campaigns across India. Write to us to
              plan one for your organisation, school, RWA or village.
            </>
          }
          primaryCta={{ label: "Get in touch", href: "/contact" }}
          secondaryCta={{ label: "Volunteer with us", href: "/volunteer" }}
        />
      </div>
    </>
  );
}
