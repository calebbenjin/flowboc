import { getGuide, guides } from "@/lib/guides";
import { ogSize, renderOgCard } from "@/lib/og-card";

export const alt = "Flowboc guide";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return guides.map((g) => ({ guide: g.slug }));
}

export default async function Image({ params }: { params: Promise<{ guide: string }> }) {
  const guide = getGuide((await params).guide);
  return renderOgCard({
    eyebrow: "Flowboc guide",
    headline: guide?.title ?? "Guides for independent instructors",
  });
}
