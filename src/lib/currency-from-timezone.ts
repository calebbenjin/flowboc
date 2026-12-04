import type { CurrencyCode } from "@/generated/prisma/enums";

// Onboarding no longer asks for a currency: it's picked from the browser's
// timezone, and instructors can change it later in Profile.
const BY_TIMEZONE: Record<string, CurrencyCode> = {
  "Africa/Lagos": "NGN",
  "Africa/Accra": "GHS",
  "Africa/Nairobi": "KES",
  "Africa/Johannesburg": "ZAR",
  // West African CFA franc (UEMOA)
  "Africa/Abidjan": "XOF",
  "Africa/Dakar": "XOF",
  "Africa/Bamako": "XOF",
  "Africa/Ouagadougou": "XOF",
  "Africa/Niamey": "XOF",
  "Africa/Lome": "XOF",
  "Africa/Porto-Novo": "XOF",
  "Africa/Bissau": "XOF",
  "Europe/London": "GBP",
  "Europe/Belfast": "GBP",
  "Europe/Guernsey": "GBP",
  "Europe/Jersey": "GBP",
  "Europe/Isle_of_Man": "GBP",
};

const EURO_ZONES = [
  "Amsterdam",
  "Andorra",
  "Athens",
  "Berlin",
  "Bratislava",
  "Brussels",
  "Busingen",
  "Dublin",
  "Helsinki",
  "Lisbon",
  "Ljubljana",
  "Luxembourg",
  "Madrid",
  "Malta",
  "Monaco",
  "Nicosia",
  "Paris",
  "Riga",
  "Rome",
  "San_Marino",
  "Tallinn",
  "Vatican",
  "Vienna",
  "Vilnius",
  "Zagreb",
];

export function currencyForTimezone(timeZone: string | undefined): CurrencyCode {
  if (!timeZone) return "USD";
  const direct = BY_TIMEZONE[timeZone];
  if (direct) return direct;
  if (timeZone.startsWith("Europe/") && EURO_ZONES.includes(timeZone.slice("Europe/".length))) {
    return "EUR";
  }
  return "USD";
}

export function browserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}
