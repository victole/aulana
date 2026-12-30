import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { tenantSlug, tenantUrl } from "@/lib/auth";
import { LangSwitch, Mark } from "@/components/ui";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.landing.metaTitle, description: t.landing.metaDescription };
}

function Shot({ src, alt, width, height, caption, className = "", priority }: { src: string; alt: string; width: number; height: number; caption: string; className?: string; priority?: boolean }) {
  return (
    <figure className={className}>
      <Image src={src} alt={alt} width={width} height={height} {...(priority && { loading: "eager", fetchPriority: "high" })} className="h-auto w-full rounded-md border border-line" />
      <figcaption className="mt-2 text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}

export default async function Landing() {
  if (await tenantSlug()) redirect("/dashboard"); // an institute's subdomain goes straight to its app
  const [demo, t] = await Promise.all([tenantUrl("demo", "/login"), getT()]);
  const L = t.landing;
  const sales = process.env.SALES_EMAIL;
  const contact = sales ? `mailto:${sales}?subject=${encodeURIComponent(L.mailSubject)}` : demo;

  return (
    <div className="mx-auto max-w-6xl px-4 md:px-8">
      <header className="flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold">
          <Mark className="h-7 w-7" /> Aulana
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <a href="#pricing" className="hidden hover:underline sm:inline">{L.pricingLink}</a>
          <Link href="/login" className="hover:underline">{L.login}</Link>
          <LangSwitch />
        </nav>
      </header>

      {/* Hero: text left (7 cols), real product shot right, dropped lower to break the axis */}
      <section className="grid gap-10 border-t border-line pt-12 pb-20 md:grid-cols-12 md:pt-20">
        <div className="md:col-span-7">
          <h1 className="text-5xl leading-[1.05] font-bold md:text-7xl">{L.heroTitle}</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">{L.heroText}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href={demo} className="btn px-5 py-3 text-base">{L.tryDemo}</a>
            <a href={contact} className="text-sm font-medium underline underline-offset-4">{L.wantIt}</a>
          </div>
          <p className="mt-4 text-sm text-muted">
            {L.demoNote} <code>directora@demo.com</code> / <code>demo1234</code>
          </p>
        </div>
        <Shot
          className="md:col-span-4 md:col-start-9 md:mt-24" priority
          src={L.images.account} width={780} height={1500}
          alt={L.shotAccountAlt}
          caption={L.shotAccountCaption}
        />
      </section>

      {/* Features: sticky heading in a narrow column, ruled list in the wide one */}
      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:sticky md:top-8 md:col-span-4 md:self-start">{L.featuresTitle}</h2>
        <ol className="md:col-span-7 md:col-start-6">
          {L.features.map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-line py-5 first:pt-0">
              <span aria-hidden className="font-display text-xl font-semibold text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-sans text-base font-semibold tracking-normal">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Wide product shot, offset one column to the right */}
      <section className="grid border-t border-line py-16 md:grid-cols-12">
        <div className="mb-6 md:col-span-4">
          <h2 className="text-3xl">{L.monthTitle}</h2>
          <p className="mt-3 text-muted">{L.monthText}</p>
        </div>
        <Shot
          className="md:col-span-8 md:col-start-5"
          src={L.images.billing} width={1600} height={1000}
          alt={L.shotBillingAlt}
          caption={L.shotBillingCaption}
        />
      </section>

      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:col-span-4">{L.startTitle}</h2>
        <ol className="space-y-6 md:col-span-7 md:col-start-6">
          {L.steps.map(([head, text]) => <li key={head}><b>{head}</b> <span className="text-muted">{text}</span></li>)}
        </ol>
      </section>

      <section id="pricing" className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-3xl">{L.pricingTitle}</h2>
          <p className="mt-3 text-sm text-muted">{L.pricingNote}</p>
        </div>
        <table className="md:col-span-7 md:col-start-6">
          <tbody>
            {L.plans.map(([name, price, text]) => (
              <tr key={name} className="border-b border-line align-top">
                <th className="py-5 pr-6 text-left font-display text-xl font-semibold whitespace-nowrap">{name}</th>
                <td className="py-5">
                  <div className="font-semibold tabular-nums">{price}</div>
                  <div className="mt-1 text-sm text-muted">{text}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="md:col-span-7 md:col-start-6">
          <a href={contact} className="btn">{L.askForMine}</a>
        </div>
      </section>

      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-12">
        <h2 className="text-3xl md:col-span-4">{L.faqTitle}</h2>
        <div className="md:col-span-7 md:col-start-6">
          {L.faq.map(([q, a]) => (
            <details key={q} className="border-b border-line py-4">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-2 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm text-muted">
        <span className="flex items-center gap-2 font-display text-base font-semibold text-ink"><Mark className="h-5 w-5" /> Aulana</span>
        <Link href="/login" className="hover:underline">{L.login}</Link>
      </footer>
    </div>
  );
}
