import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CountryLanding } from "@/components/landing/CountryLanding";
import { countryMetadata, getCountryPrices } from "@/lib/country-page";
import { getMarket, siteMarkets } from "@/lib/site";

// One page per market (/in/ng, /in/gh, /in/ke, /in/za, /in/ci), for
// "booking app for yoga instructors in Kenya"-style searches and answers.
export const dynamicParams = false;
// Prices come from the database; refresh hourly rather than per request.
export const revalidate = 3600;

export function generateStaticParams() {
  return siteMarkets.map((m) => ({ country: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const market = getMarket((await params).country);
  if (!market) return {};
  return countryMetadata(market, "en", await getCountryPrices(market));
}

export default async function CountryPage({ params }: { params: Promise<{ country: string }> }) {
  const market = getMarket((await params).country);
  if (!market) notFound();
  return <CountryLanding market={market} lang="en" prices={await getCountryPrices(market)} />;
}
