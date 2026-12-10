import Link from "next/link";
import type { Locale } from "@/content/config";
import { radarCopy } from "@/content/radar";
import { radarData, featuredContent } from "@/lib/radar/data";
import { displayDate } from "@/lib/radar/domain";
import type { News } from "@/lib/radar/schema";
import { RadarArtwork } from "./RadarArtwork";
import { OutLink } from "./RadarCard";
import styles from "./radar-home.module.css";

function StoryMeta({ story, locale }: { story: News; locale: Locale }) {
  return (
    <p className={styles.meta}>
      <bdi>{story.sourceName}</bdi>
      <span aria-hidden>·</span>
      <time dateTime={story.publishedAt}>{displayDate(story.publishedAt, locale)}</time>
    </p>
  );
}

export async function RadarHome({ locale }: { locale: Locale }) {
  const t = radarCopy[locale];
  const radarPath = `/${locale}/ai-radar`;
  const [data, featured] = await Promise.all([
    radarData({ kind: "news", limit: 3, lang: locale }),
    featuredContent(locale),
  ]);
  const [lead, ...stories] = data.items.filter((item): item is News => item.kind === "news");
  const arrow = locale === "he" ? "←" : "→";

  return (
    <section className={`section ${styles.section}`} aria-labelledby="home-radar-title">
      <div className="shell">
        <div className={styles.heading}>
          <div>
            <p className="eyebrow" lang="en">AI RADAR</p>
            <h2 id="home-radar-title" className="h2 mt-3 text-brand">{t.homeTitle}</h2>
            <p className={styles.intro}>{t.homeBody}</p>
          </div>
          <Link href={radarPath} className="btn btn-ghost">
            {t.explore} <span aria-hidden>{arrow}</span>
          </Link>
        </div>

        {lead ? (
          <div className={`${styles.stories} ${stories.length ? styles.withRail : ""}`}>
            <article className={styles.lead}>
              <Link href={`${radarPath}/news/${lead.id}`} className={styles.leadLink} aria-labelledby="home-radar-lead">
                <div className={styles.cover}>
                  <RadarArtwork item={lead} locale={locale} variant="feature" />
                </div>
                <div className={styles.leadContent}>
                  <StoryMeta story={lead} locale={locale} />
                  <h3 id="home-radar-lead"><bdi>{lead.title[locale]}</bdi></h3>
                  {lead.summary[locale] && <p className={styles.summary}><bdi>{lead.summary[locale]}</bdi></p>}
                  <span className={styles.readStory}>{t.storyLink} <span aria-hidden>{arrow}</span></span>
                </div>
              </Link>
            </article>

            {stories.length > 0 && (
              <aside className={styles.rail} aria-labelledby="home-radar-more">
                <h3 id="home-radar-more">{t.onOurRadar}</h3>
                <ul>
                  {stories.map((item) => (
                    <li key={item.id}>
                      <Link href={`${radarPath}/news/${item.id}`} className={styles.storyLink} aria-labelledby={`home-radar-${item.id}`}>
                        <div className={styles.thumbnail}>
                          <RadarArtwork item={item} locale={locale} variant="small" />
                        </div>
                        <div className={styles.storyCopy}>
                          <StoryMeta story={item} locale={locale} />
                          <h4 id={`home-radar-${item.id}`}><bdi>{item.title[locale]}</bdi></h4>
                        </div>
                        <span className={styles.storyArrow} aria-hidden>{arrow}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        ) : (
          <p className={styles.empty}>{data.unavailable ? t.unavailable : t.never}</p>
        )}

        {(featured.model || featured.event) && (
          <div className={styles.highlights}>
            {featured.model && (
              <article className={styles.highlight}>
                <p className={styles.highlightLabel}>{t.models}</p>
                <h3>
                  <OutLink href={featured.model.sourceUrl} className={styles.highlightLink}>
                    <bdi>{featured.model.title[locale]}</bdi>
                  </OutLink>
                </h3>
                <p className={styles.highlightDescription}><bdi>{featured.model.summary[locale]}</bdi></p>
              </article>
            )}
            {featured.event && (
              <article className={styles.highlight}>
                <p className={styles.highlightLabel}>{t.upcoming}</p>
                <h3>
                  <Link href={`${radarPath}/events/${featured.event.id}`} className={styles.highlightLink}>
                    <bdi>{featured.event.title[locale]}</bdi> <span aria-hidden>{arrow}</span>
                  </Link>
                </h3>
                <p className={styles.highlightDescription}>
                  <time dateTime={featured.event.startsAt}>
                    {displayDate(featured.event.startsAt, locale, featured.event.timezone)}
                  </time>
                  {" · "}<bdi>{featured.event.location[locale]}</bdi>
                </p>
              </article>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
