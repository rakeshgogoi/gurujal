/**
 * /unsubscribe — where the "Unsubscribe" link at the foot of every
 * GuruJal newsletter leads. Shows the address and asks the reader to
 * confirm (so link scanners that open every URL in an email can't
 * unsubscribe people by accident), then records the opt-out.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { verifyUnsubscribe } from "@/lib/newsletter/server";
import { confirmUnsubscribe } from "./actions";

export const metadata: Metadata = {
  title: "Unsubscribe — GuruJal",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-brand-mist">
      <div className="mx-auto flex min-h-[60vh] max-w-xl items-center px-6 py-20">
        <div className="w-full rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-brand-soft/70 sm:p-10">
          <h1 className="text-2xl font-semibold tracking-tight text-brand-ink sm:text-3xl">
            {title}
          </h1>
          <div className="mt-4 text-base leading-relaxed text-brand-muted">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default async function UnsubscribePage({ searchParams }: Props) {
  const params = await searchParams;
  const status = first(params.status);
  const e = first(params.e);
  const t = first(params.t);

  if (status === "done") {
    return (
      <Card title="You're unsubscribed">
        <p>
          You won&apos;t receive GuruJal newsletters any more. If this was a
          mistake, write to{" "}
          <a className="text-brand-teal underline" href="mailto:communications@gurujal.org">
            communications@gurujal.org
          </a>{" "}
          and we&apos;ll add you back.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-brand-teal px-6 py-3 text-sm font-semibold text-white hover:bg-brand-teal-dark"
        >
          Visit gurujal.org
        </Link>
      </Card>
    );
  }

  const email = verifyUnsubscribe(e, t);
  if (!email) {
    return (
      <Card title="This link doesn't work">
        <p>
          The unsubscribe link is incomplete or has expired. Please use the
          link from the newsletter email again, or write to{" "}
          <a className="text-brand-teal underline" href="mailto:communications@gurujal.org?subject=Unsubscribe">
            communications@gurujal.org
          </a>{" "}
          and we&apos;ll remove you.
        </p>
      </Card>
    );
  }

  return (
    <Card title="Unsubscribe from GuruJal newsletters?">
      <p>
        We&apos;ll stop sending newsletters to{" "}
        <strong className="text-brand-ink">{email}</strong>.
      </p>
      {status === "error" && (
        <p className="mt-3 text-sm font-semibold text-red-700">
          Something went wrong on our side — please try again.
        </p>
      )}
      <form action={confirmUnsubscribe} className="mt-6">
        <input type="hidden" name="e" value={e} />
        <input type="hidden" name="t" value={t} />
        <button
          type="submit"
          className="rounded-full bg-brand-orange px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          Yes, unsubscribe me
        </button>
      </form>
    </Card>
  );
}
