import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { money } from "@/lib/demo";
import { RenewButton } from "./renew-button";

export const metadata: Metadata = { title: "Renew your membership", robots: { index: false } };

// Landing page for the renewal email's link — one tap to pay for the next
// month, nothing to type.
export default async function RenewPage({
  params,
}: {
  params: Promise<{ slug: string; passId: string }>;
}) {
  const { slug, passId } = await params;
  const pass = await prisma.pass.findFirst({
    where: { id: passId, kind: "MEMBERSHIP", paymentStatus: "PAID", instructor: { slug } },
    include: { product: true, instructor: { select: { name: true, timezone: true } } },
  });
  if (!pass) notFound();

  const ends = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: pass.instructor.timezone,
  }).format(pass.expiresAt!);
  const ended = pass.expiresAt! <= new Date();

  return (
    <main className="grid min-h-screen place-items-center bg-[#faf8f4] px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {pass.instructor.name}
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Renew {pass.product.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {ended
            ? `Your membership ended on ${ends}. Renewing starts a new month today.`
            : `Your membership runs until ${ends}. The new month starts when this one ends.`}
        </p>
        <p className="mt-5 text-3xl font-semibold">
          {money(pass.product.price, pass.currency)}
          <span className="text-base font-normal text-muted-foreground"> /month</span>
        </p>
        <RenewButton slug={slug} passId={pass.id} />
        <Link
          href={`/${slug}/passes`}
          className="mt-4 inline-block text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          See all packs & memberships
        </Link>
      </div>
    </main>
  );
}
