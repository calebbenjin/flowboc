import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CountryLanding } from "@/components/landing/CountryLanding";
import { countryMetadata, getCountryPrices } from "@/lib/country-page";
import { getMarket, siteMarkets } from "@/lib/site";

// French version for the CFA markets, where instructors and students ask
// answer engines in French.
export const dynamicParams = false;
// Prices come from the database; refresh hourly rather than per request.
export const revalidate = 3600;

export function generateStaticParams() {
  return siteMarkets.filter((m) => m.french).map((m) => ({ country: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const market = getMarket((await params).country);
  if (!market?.french) return {};
  return countryMetadata(market, "fr", await getCountryPrices(market));
}

export default async function CountryPageFr({ params }: { params: Promise<{ country: string }> }) {
  const market = getMarket((await params).country);
  if (!market?.french) notFound();
  return <CountryLanding market={market} lang="fr" prices={await getCountryPrices(market)} />;
}
