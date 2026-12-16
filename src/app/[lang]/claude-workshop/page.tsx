import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CircuitFlow } from "@/components/CircuitFlow";
import { ClaudeWorkshopForm } from "@/components/forms/ClaudeWorkshopForm";
import { getDict } from "@/content";
import { claudeCopy } from "@/content/claude-workshop";
import { claudeWorkshop, isLocale } from "@/content/config";
import { isUpcomingDate } from "@/lib/events";

type PageProps = { params: Promise<{ lang: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const event = getDict(lang).events.items["claude-workshop"];
  const { description } = claudeCopy[lang];
  const url = `/${lang}${claudeWorkshop.path}`;
  const title = `Beyond the Prompt · ${event.title}`;
  return {
    title,
    description,
    alternates: { canonical: url, languages: { he: `/he${claudeWorkshop.path}`, en: `/en${claudeWorkshop.path}` } },
    openGraph: {
      title, description, url, siteName: "Future Builders", type: "website",
      locale: lang === "he" ? "he_IL" : "en_US",
      images: [{ url: claudeWorkshop.image, width: 1254, height: 1254, alt: event.imageAlt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [claudeWorkshop.image] },
  };
}

export default async function ClaudeWorkshopPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDict(lang);
  const event = dict.events.items["claude-workshop"];
  const t = claudeCopy[lang];
  const open = isUpcomingDate(claudeWorkshop.date);
  const { fullName, phone, email, year, degree } = dict.workshop.fields;

  return (
    <>
      <section className="brand-sky relative overflow-hidden">
        <CircuitFlow variant={0} />
        <div className="shell relative grid items-center gap-7 pb-10 pt-24 text-center lg:grid-cols-2 lg:gap-12 lg:text-start">
          <div>
            <h1 className="h1 text-brand"><bdi>{event.tagline}</bdi></h1>
            <p className="mt-3 text-xl font-semibold text-brand">{event.title}</p>
            <p className="lede mt-3">{t.description}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
              <time dateTime={`${claudeWorkshop.date}T17:30:00+02:00`} dir="ltr" className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm font-semibold text-brand">{event.date}</time>
              <span className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm font-semibold text-brand">{event.venue}</span>
            </div>
            {open && <a href="#register" className="btn btn-primary mt-6">{event.cta}</a>}
          </div>
          <Image src={claudeWorkshop.image} width={1254} height={1254} sizes="(max-width: 450px) 90vw, (max-width: 1023px) 384px, 448px" preload
            alt={event.imageAlt} className="mx-auto h-auto w-full max-w-sm rounded-3xl shadow-xl lg:max-w-md" />
        </div>
      </section>
      <section id="register" className="section scroll-mt-20 bg-cloud">
        <div className="shell max-w-3xl">
          {open ? (
            <ClaudeWorkshopForm locale={lang} fields={{ fullName, phone, email, year, degree }} requiredNote={dict.workshop.requiredNote} />
          ) : (
            <div className="card p-7 text-center sm:p-10"><h2 className="h3 text-brand">{t.closed}</h2></div>
          )}
        </div>
      </section>
    </>
  );
}
