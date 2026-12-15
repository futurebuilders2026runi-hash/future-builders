import type { LearningResource, Locale } from "@/content/config";

/** A featured learning resource in the AI Radar knowledge hub: syllabus, a starting tip and lecture links. */
export function LearningResourceCard({ resource, locale }: { resource: LearningResource; locale: Locale }) {
  const he = locale === "he";

  return (
    <article
      id={resource.anchor}
      aria-labelledby={`${resource.anchor}-title`}
      className="min-w-0 scroll-mt-28 overflow-hidden rounded-3xl border border-line bg-white"
    >
      {/* min-w-0 on grid children: long LTR terms must wrap, not widen the column */}
      <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            {resource.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resource.logo} alt={resource.source} width={56} height={56} className="h-14 w-14 shrink-0" />
            )}
            <p className="text-xs font-medium tracking-wide text-accent">{resource.eyebrow[locale]}</p>
          </div>
          <h2 id={`${resource.anchor}-title`} dir="ltr" className="h2 mt-3 break-words text-start text-brand rtl:text-right">
            {resource.title}
          </h2>
          <p className="mt-2 text-lg font-medium text-brand/85">{resource.subtitle[locale]}</p>
          <p className="mt-4 leading-relaxed text-(--muted-fg)">{resource.intro[locale]}</p>

          <div className="mt-6 rounded-2xl border border-accent/25 bg-accent/5 p-4">
            <p className="font-semibold text-brand">{resource.tip.title[locale]}</p>
            <p className="mt-1 text-sm leading-relaxed text-(--muted-fg)">{resource.tip.body[locale]}</p>
          </div>

          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary mt-6 w-full whitespace-normal text-center sm:w-auto"
          >
            {resource.courseCta[locale]}
            <span aria-hidden>↗</span>
          </a>
        </div>

        <div className="min-w-0">
          <h3 className="field-label">{he ? "מה לומדים" : "What it covers"}</h3>
          <ol className="mt-1 divide-y divide-line border-y border-line">
            {resource.syllabus.map((topic, i) => (
              <li key={topic.title.en} className="flex gap-4 py-3.5">
                <span className="mt-0.5 text-xs font-semibold tabular-nums text-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-brand">{topic.title[locale]}</p>
                  <p className="mt-1 break-words text-sm leading-relaxed text-(--muted-fg)">{topic.body[locale]}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="border-t border-line bg-cloud p-5 sm:p-8">
        <h3 className="field-label">{he ? "ההרצאות שכדאי להתחיל מהן" : "Lectures to start with"}</h3>
        <ul className="mt-2 grid gap-4 sm:grid-cols-3">
          {resource.videos.map((video) => (
            <li key={video.url}>
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-[0_20px_40px_-28px_rgb(11_42_107/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="relative block aspect-video overflow-hidden bg-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={video.image}
                    alt=""
                    width={960}
                    height={540}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 grid place-items-center bg-ink/10 transition-colors group-hover:bg-ink/20"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-white/95 shadow-lg">
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                        <path d="M5 3.5v9l7.5-4.5L5 3.5Z" fill="var(--color-brand)" />
                      </svg>
                    </span>
                  </span>
                  <span className="absolute start-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[0.6875rem] font-semibold text-brand">
                    {video.label[locale]}
                  </span>
                </span>
                <span className="block p-4">
                  <span className="block font-semibold leading-snug text-brand">{video.title[locale]}</span>
                  <span dir="ltr" className="mt-1 block text-xs text-(--muted-fg) rtl:text-right">
                    {video.meta}
                  </span>
                  <span className="mt-2 inline-block text-sm font-medium text-accent">
                    {he ? "לצפייה ביוטיוב ↗" : "Watch on YouTube ↗"}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
