import { notFound, redirect } from "next/navigation";
import { claudeWorkshop, isLocale } from "@/content/config";

export default async function ClaudeWorkshopPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  redirect(claudeWorkshop.url);
}
