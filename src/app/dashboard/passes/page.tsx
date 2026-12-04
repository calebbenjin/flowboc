import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentInstructor } from "@/lib/get-current-instructor";
import { canUseProOffers } from "@/lib/offer-access";
import { payoutReady } from "@/lib/payout-setup";
import { payoutProviderForCurrency } from "@/lib/payout";
import { DashboardShell } from "@/components/DashboardShell";
import { siteHost } from "@/lib/site";
import { PassesDashboard } from "./passes-client";

export const metadata: Metadata = {
  title: "Packs & memberships — Flowboc",
  description: "Sell class packs and monthly memberships to your regular students.",
};

export default async function PassesPage() {
  const instructor = await getCurrentInstructor();
  if (!instructor) redirect("/onboarding");

  const now = new Date();
  const products = await prisma.passProduct.findMany({
    where: { instructorId: instructor.id },
    orderBy: [{ active: "desc" }, { kind: "asc" }, { price: "asc" }],
    include: {
      _count: {
        select: {
          passes: {
            where: { paymentStatus: "PAID", startsAt: { lte: now }, expiresAt: { gt: now } },
          },
        },
      },
    },
  });

  return (
    <DashboardShell>
      <PassesDashboard
        currency={instructor.currency}
        canSellMemberships={canUseProOffers(instructor)}
        payoutReady={payoutReady(instructor)}
        currencySupported={payoutProviderForCurrency(instructor.currency) === "PAYSTACK"}
        passesLink={`${siteHost}/${instructor.slug}/passes`}
        products={products.map((p) => ({
          id: p.id,
          kind: p.kind,
          name: p.name,
          credits: p.credits,
          price: p.price,
          validityDays: p.validityDays,
          active: p.active,
          activeCount: p._count.passes,
        }))}
      />
    </DashboardShell>
  );
}
