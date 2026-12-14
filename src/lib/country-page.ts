import type { Metadata } from "next";
import { countryCopy, type CountryPrices } from "@/components/landing/CountryLanding";
import { getActivePlansForCurrency } from "@/lib/subscription-plans";
import type { SiteMarket } from "@/lib/site";

// Monthly Starter/Pro prices for a market, or null while that currency's
// plans aren't fully set up (the page then just leaves prices out).
export async function getCountryPrices(market: SiteMarket): Promise<CountryPrices> {
  const plans = await getActivePlansForCurrency(market.currency);
  const starter = plans.STARTER.MONTHLY?.price;
  const pro = plans.PRO.MONTHLY?.price;
  return starter && pro ? { starter, pro } : null;
}

export function countryMetadata(
  market: SiteMarket,
  lang: "en" | "fr",
  prices: CountryPrices,
): Metadata {
  const { title, description } = countryCopy(market, lang, prices);
  const path = lang === "fr" ? `/in/${market.slug}/fr` : `/in/${market.slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: path,
      ...(market.french
        ? {
            languages: {
              en: `/in/${market.slug}`,
              [`fr-${market.code}`]: `/in/${market.slug}/fr`,
            },
          }
        : {}),
    },
    openGraph: {
      title: `Flowboc — ${title}`,
      description,
      type: "website",
      url: path,
      siteName: "Flowboc",
      locale: `${lang}_${market.code}`,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
