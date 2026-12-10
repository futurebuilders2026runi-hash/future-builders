import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkshopBoard } from "@/components/workshop/WorkshopBoard";
import { isLocale } from "@/content/config";
import { workshopBoardCopy, workshopBoardTitle } from "@/content/workshop-board";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    title: `${workshopBoardTitle} | Future Builders`,
    description: workshopBoardCopy[lang].metadata,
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
  return <WorkshopBoard locale={lang} />;
}
