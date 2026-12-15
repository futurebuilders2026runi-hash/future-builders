import Link from "next/link";
import { Reveal } from "../Reveal";
import { companyPartners, learningResources, partners } from "@/content/config";
import { PartnerCard } from "../PartnerCard";
import type { Dict } from "@/content";
import type { Locale } from "@/content/config";

export function Industry({ locale, dict }: { locale: Locale; dict: Dict }) {
  const { industry } = dict;

  return (
    <section id="partners" className="section border-b border-line bg-white" aria-labelledby="industry-title">
      <div className="shell text-start">
        <div className="grid gap-4 md:grid-cols-2 md:items-end md:gap-12">
          <Reveal>
            <p className="text-xs font-medium text-(--muted-fg)">{industry.eyebrow}</p>
            <h2 id="industry-title" className="h2 mt-3">{industry.title}</h2>
          </Reveal>

          <div className="space-y-4">
            {industry.body.map((paragraph, i) => (
              <Reveal key={i} delay={0.08 + i * 0.08}>
                <p className="text-base leading-7 text-(--muted-fg)">{paragraph}</p>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Partners */}
        <Reveal delay={0.1}>
          <div className="partner-showcase mt-8">
            <p className="text-sm text-(--muted-fg)">
              {industry.partnersLabel}
            </p>
            <ul className="partner-logo-grid mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-y border-line py-4 md:grid-cols-3 lg:grid-cols-6" aria-label={industry.partnersLabel}>
              {companyPartners.map((partner) => {
                const logo = partner.logo ? (
                  // Official logos retain their own colors and proportions.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={partner.logo} alt={partner.name} width={partner.logoWidth ?? 140} height={48} loading="lazy" decoding="async" style={{ width: partner.logoWidth ?? 140 }} />
                ) : (
                  <span className="text-xl font-medium text-ink" dir="ltr">{partner.name}</span>
                );
                return (
                  <li key={partner.id} className="min-w-0">
                    {partner.url ? (
                      <a href={partner.url} target="_blank" rel="noopener noreferrer" className="partner-logo-tile" aria-label={partner.name}>{logo}</a>
                    ) : (
                      <div className="partner-logo-tile">{logo}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-(--muted-fg)">{industry.partnersMore}</p>
              <Link href={`/${locale}/companies`} className="text-sm font-medium text-accent underline underline-offset-4">{industry.partnersCta}</Link>
            </div>
          </div>
        </Reveal>

        {/* Industry sessions */}
        <ul className="my-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {industry.sessions.map((session, i) => (
            <Reveal as="li" key={session.title} delay={i * 0.06}>
              <article>
                <h3 className="text-sm font-medium text-brand">{session.title}</h3>
                <p className="mt-2 text-sm leading-6 text-(--muted-fg)">
                  {session.body}
                </p>
              </article>
            </Reveal>
          ))}
        </ul>

        {partners.length > 0 && (
          <div className="mt-10">
            <h3 className="mb-2 text-base font-medium text-brand">{industry.communityLabel}</h3>
            {partners.map((partner) => (
              <Reveal key={partner.id}>
                {learningResources
                  .filter((resource) => resource.homeBefore === partner.id)
                  .map((resource) => (
                    <article key={resource.id} className="partner-resource partner-resource-featured" aria-labelledby={`home-${resource.id}`}>
                      <div className="partner-resource-person flex items-start gap-4">
                        {resource.logo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={resource.logo} alt={resource.source} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="mb-2 inline-block rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                            {resource.home.badge[locale]}
                          </span>
                          <h3 id={`home-${resource.id}`}>{resource.home.name[locale]}</h3>
                          <p className="partner-resource-role">
                            <bdi dir="ltr">{resource.title}</bdi> · {resource.home.role[locale]}
                          </p>
                          <p className="partner-resource-name" dir="ltr">{resource.source}</p>
                        </div>
                      </div>
                      <div className="partner-resource-body">
                        <p className="partner-resource-description">{resource.home.description[locale]}</p>
                        {/* A full page load: the radar page streams in, so client-side navigation
                            would try to jump to the anchor before the course has rendered. */}
                        <a href={`/${locale}/ai-radar#${resource.anchor}`} className="btn btn-primary mt-4 w-full sm:w-auto">
                          {resource.home.cta[locale]}
                          <span aria-hidden className="rtl:-scale-x-100">→</span>
                        </a>
                      </div>
                    </article>
                  ))}
                <PartnerCard partner={partner} locale={locale} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
