"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireInstructor } from "@/lib/require-instructor";
import { canUseProOffers } from "@/lib/offer-access";
import { needsPayoutSetup } from "@/lib/payout-setup";
import { MEMBERSHIP_DAYS } from "@/lib/passes";
import { payoutProviderForCurrency } from "@/lib/payout";

type ActionResult = { ok: true } | { ok: false; error: string };

function revalidate(slug: string) {
  revalidatePath("/dashboard/passes");
  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/passes`);
}

export async function savePassProduct(input: {
  id?: string;
  kind: "PACK" | "MEMBERSHIP";
  name: string;
  credits: number | null;
  price: number;
  validityDays: number;
}): Promise<ActionResult> {
  const instructor = await requireInstructor();
  const name = input.name.trim();
  const isPack = input.kind === "PACK";

  if (!isPack && !canUseProOffers(instructor)) {
    return { ok: false, error: "Memberships are included with Pro." };
  }
  if (!name) return { ok: false, error: "Give it a name students will recognise." };
  if (!Number.isInteger(input.price) || input.price < 1) {
    return { ok: false, error: "Enter a price above zero." };
  }
  if (isPack && (!Number.isInteger(input.credits) || input.credits! < 2 || input.credits! > 100)) {
    return { ok: false, error: "A pack needs between 2 and 100 classes." };
  }
  if (
    !isPack &&
    input.credits !== null &&
    (!Number.isInteger(input.credits) || input.credits < 1)
  ) {
    return { ok: false, error: "Enter how many classes a month, or choose unlimited." };
  }
  if (isPack && (!Number.isInteger(input.validityDays) || input.validityDays < 7)) {
    return { ok: false, error: "A pack should last at least 7 days." };
  }
  if (payoutProviderForCurrency(instructor.currency) !== "PAYSTACK") {
    return {
      ok: false,
      error: `Packs and memberships can't be sold in ${instructor.currency} yet.`,
    };
  }
  if (needsPayoutSetup(instructor, input.price)) {
    return { ok: false, error: "Connect your payout account first, so students can pay you." };
  }

  const data = {
    kind: input.kind,
    name: name.slice(0, 80),
    credits: input.credits,
    price: input.price,
    validityDays: isPack ? Math.min(input.validityDays, 730) : MEMBERSHIP_DAYS,
  };

  if (input.id) {
    const updated = await prisma.passProduct.updateMany({
      where: { id: input.id, instructorId: instructor.id },
      data,
    });
    if (updated.count === 0) return { ok: false, error: "That option no longer exists." };
  } else {
    await prisma.passProduct.create({ data: { ...data, instructorId: instructor.id } });
  }

  revalidate(instructor.slug);
  return { ok: true };
}

// Hidden from sale without touching passes students already bought.
export async function setPassProductActive(id: string, active: boolean): Promise<ActionResult> {
  const instructor = await requireInstructor();
  await prisma.passProduct.updateMany({
    where: { id, instructorId: instructor.id },
    data: { active },
  });
  revalidate(instructor.slug);
  return { ok: true };
}

// Only possible before anyone has bought it; after that, pause it instead.
export async function deletePassProduct(id: string): Promise<ActionResult> {
  const instructor = await requireInstructor();
  const sold = await prisma.pass.count({ where: { productId: id } });
  if (sold > 0) {
    return { ok: false, error: "Students have bought this, so it can only be paused." };
  }
  await prisma.passProduct.deleteMany({ where: { id, instructorId: instructor.id } });
  revalidate(instructor.slug);
  return { ok: true };
}
