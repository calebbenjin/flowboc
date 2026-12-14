export const siteUrl = process.env["NEXT_PUBLIC_SITE_URL"] ?? "https://www.flowboc.com";

// Bare host, no protocol — for display strings like "flowboc.com/{slug}".
// Derived from siteUrl rather than hardcoded again so the domain only ever
// lives in one place.
export const siteHost = siteUrl.replace(/^https?:\/\//, "");

export const siteName = "Flowboc";

export const supportEmail = "hello@flowboc.com";
export const contactEmail = "mail@flowboc.com";

export const siteTitle =
  "Flowboc — Booking and payments for yoga and fitness instructors in Africa";

export const siteDescription =
  "Booking software for independent yoga, pilates, barre and fitness instructors across Africa. Share one booking link and get paid in naira, cedi, shilling, rand or CFA — by card, bank or mobile money — in Nigeria, Ghana, Kenya, South Africa and Côte d'Ivoire.";

// Every market gets equal weight here: Flowboc is pan-African, not
// Nigeria-first (see siteMarkets below).
export const siteKeywords = [
  "best booking app for yoga instructors in Africa",
  "yoga booking software Africa",
  "class booking app Africa",
  "yoga booking app Nigeria",
  "yoga booking software Ghana",
  "yoga booking app Kenya M-Pesa",
  "yoga booking software South Africa",
  "logiciel de réservation yoga Côte d'Ivoire",
  "pilates booking app Africa",
  "barre class booking software",
  "fitness class booking software Africa",
  "personal trainer booking app Africa",
  "accept mobile money for classes",
  "class pack booking software",
  "Paystack booking page",
  "independent yoga instructor tools",
];

// Where online payments and subscriptions are live — kept in step with
// PAYSTACK_CURRENCIES / SUBSCRIPTION_CURRENCIES. Feeds areaServed in the
// landing page's structured data so search engines see the actual market.
export type SiteMarket = {
  country: string;
  code: string;
  // URL segment for the /in/[country] page.
  slug: string;
  currency: "NGN" | "GHS" | "KES" | "ZAR" | "XOF";
  currencyName: string;
  // How students can pay there through Paystack. Kept conservative: what
  // appears at checkout also depends on the instructor's Paystack setup.
  paymentMethods: string[];
  cities: string[];
  // A French version of the country page exists (CFA markets).
  french?: boolean;
};

export const siteMarkets: SiteMarket[] = [
  {
    country: "Nigeria",
    code: "NG",
    slug: "ng",
    currency: "NGN",
    currencyName: "Nigerian naira",
    paymentMethods: ["card", "bank payment"],
    cities: ["Lagos", "Abuja", "Port Harcourt"],
  },
  {
    country: "Ghana",
    code: "GH",
    slug: "gh",
    currency: "GHS",
    currencyName: "Ghanaian cedi",
    paymentMethods: ["card", "mobile money"],
    cities: ["Accra", "Kumasi", "Takoradi"],
  },
  {
    country: "Kenya",
    code: "KE",
    slug: "ke",
    currency: "KES",
    currencyName: "Kenyan shilling",
    paymentMethods: ["card", "M-Pesa"],
    cities: ["Nairobi", "Mombasa", "Kisumu"],
  },
  {
    country: "South Africa",
    code: "ZA",
    slug: "za",
    currency: "ZAR",
    currencyName: "South African rand",
    paymentMethods: ["card"],
    cities: ["Cape Town", "Johannesburg", "Durban"],
  },
  {
    country: "Côte d'Ivoire",
    code: "CI",
    slug: "ci",
    currency: "XOF",
    currencyName: "West African CFA franc",
    paymentMethods: ["card", "mobile money"],
    cities: ["Abidjan", "Yamoussoukro", "Bouaké"],
    french: true,
  },
];

export function getMarket(slug: string) {
  return siteMarkets.find((m) => m.slug === slug);
}

// Flowboc's own profiles: shown in the site footers and published as the
// Organization's sameAs so answer engines tie them to one entity.
export const siteSocialLinks = [
  { platform: "instagram", label: "Instagram", href: "https://www.instagram.com/flowboc.app/" },
  { platform: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@flowboc" },
] as const;

export const siteSocials: string[] = siteSocialLinks.map((s) => s.href);

// IndexNow key (public by design: it is served at /{key}.txt). See
// src/lib/indexnow.ts.
export const indexNowKey = "6f3c9a1e2b7d4c58a0e9f1b3d5c7a942";
