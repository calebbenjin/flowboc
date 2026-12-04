import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getPublicInstructor } from "@/lib/public-instructor";
import { canUseProOffers } from "@/lib/offer-access";
import { canUseProDesign } from "@/lib/public-page-theme";
import { PassesClient } from "./passes-client";
import { verifyPassPurchase } from "./actions";
import { canSellPasses } from "@/lib/passes";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const instructor = await getPublicInstructor(slug);
  if (!instructor) return {};
  return {
    title: `Class packs and memberships with ${instructor.name}`,
    description: `Save on regular classes with ${instructor.name}. Buy a class pack or membership and book with your email.`,
    alternates: { canonical: `/${slug}/passes` },
  };
}

// Buy a pass, check what's left on one, and land here after paying
// (Paystack appends ?reference= to the callback URL).
export default async function PassesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reference?: string; buy?: string }>;
}) {
  const { slug } = await params;
  const { reference, buy } = await searchParams;
  const instructor = await getPublicInstructor(slug);
  if (!instructor?.onboardingCompletedAt) notFound();

  const [products, purchase] = await Promise.all([
    prisma.passProduct.findMany({
      where: {
        instructorId: instructor.id,
        active: true,
        ...(canUseProOffers(instructor) ? {} : { kind: "PACK" as const }),
      },
      orderBy: [{ kind: "asc" }, { price: "asc" }],
    }),
    reference ? verifyPassPurchase(reference) : null,
  ]);

  return (
    <PassesClient
      slug={slug}
      instructorName={instructor.name}
      instructorPhoto={instructor.photoUrl}
      currency={instructor.currency}
      accentColor={
        canUseProDesign(instructor) && /^#[0-9a-fA-F]{6}$/.test(instructor.themeColor)
          ? instructor.themeColor
          : "#6355ff"
      }
      canPay={canSellPasses(instructor)}
      products={products.map((p) => ({
        id: p.id,
        kind: p.kind,
        name: p.name,
        credits: p.credits,
        price: p.price,
        validityDays: p.validityDays,
      }))}
      purchase={purchase}
      // ?buy=<id> from a pricing card on the fitness templates opens that
      // option's checkout straight away.
      initialBuyId={canSellPasses(instructor) && !reference ? (buy ?? null) : null}
    />
  );
}
