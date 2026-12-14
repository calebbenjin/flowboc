import { ogSize, renderOgCard } from "@/lib/og-card";

export const alt = "Flowboc booking software";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return ["pilates", "barre", "fitness", "dance"].map((discipline) => ({ discipline }));
}

export default async function Image({ params }: { params: Promise<{ discipline: string }> }) {
  const { discipline } = await params;
  return renderOgCard({
    eyebrow: `For ${discipline} instructors`,
    headline: "Take bookings. Get paid. In one link.",
    subhead: "Payments in naira, cedi, shilling, rand and CFA, across Africa.",
  });
}
