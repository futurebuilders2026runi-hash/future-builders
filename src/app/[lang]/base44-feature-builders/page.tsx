import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkshopBoard } from "@/components/workshop/WorkshopBoard";
import { getDict } from "@/content";
import { isLocale } from "@/content/config";
import { poolNoteCopy, workshopBoardCopy, workshopBoardTitle } from "@/content/workshop-board";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const title = `${workshopBoardTitle} | Future Builders`;
  const description = workshopBoardCopy[lang].metadata;
  const path = `/${lang}/base44-feature-builders`;
  const images = [{
    url: "/events/base44-feature-builders-og.jpg",
    width: 1320,
    height: 1343,
    type: "image/jpeg",
    alt: getDict(lang).workshop.imageAlt,
  }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title,
      description,
      url: path,
      siteName: "Future Builders",
      locale: lang === "he" ? "he_IL" : "en_US",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function WorkshopBoardPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <WorkshopBoard locale={lang} poolIdeas={poolNoteCopy(getDict(lang))} />;
}
