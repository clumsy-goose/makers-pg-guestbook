import type { Metadata } from "next";
import { headers } from "next/headers";
import { StarterPage } from "@/components/starter-page";
import { DICT, type Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

function detectLocaleFromHost(host: string): Locale {
  return host.toLowerCase().includes(".cool") ? "zh" : "en";
}

async function resolveRequestLocale(): Promise<Locale> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  return detectLocaleFromHost(host);
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestLocale();
  return {
    title: DICT[locale].metaTitle,
  };
}

export default async function HomePage() {
  const initialLocale = await resolveRequestLocale();
  return <StarterPage initialLocale={initialLocale} />;
}
