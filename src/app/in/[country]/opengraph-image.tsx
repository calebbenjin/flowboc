import { getMarket, siteMarkets } from "@/lib/site";
import { ogSize, renderOgCard } from "@/lib/og-card";

export const alt = "Flowboc booking software";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return siteMarkets.map((m) => ({ country: m.slug }));
}

export default async function Image({ params }: { params: Promise<{ country: string }> }) {
  const market = getMarket((await params).country);
  if (!market)
    return renderOgCard({ eyebrow: "Flowboc", headline: "Booking software for instructors" });
  return renderOgCard({
    eyebrow: `For instructors in ${market.country}`,
    headline: `Bookings and payments for your classes, in ${market.currencyName}.`,
    subhead: `Students pay by ${market.paymentMethods.join(" or ")}. No account needed.`,
  });
}
