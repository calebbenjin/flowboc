"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { LIVE_ACCOUNT } from "@/lib/account-status";
import { canUseProOffers } from "@/lib/offer-access";
import { accessBlockedReason } from "@/lib/trial";
import { payoutProviderForCurrency } from "@/lib/payout";
import { initializeTransaction, verifyTransaction, PaystackError } from "@/lib/paystack";
import { sendStudentCodeEmail } from "@/lib/email";
import { checkStudentCode, createStudentCode, finalizePassPurchase, passesUrl } from "@/lib/passes";

type Fail = { ok: false; error: string };

const instructorSelect = {
  id: true,
  slug: true,
  name: true,
  currency: true,
  timezone: true,
  planTier: true,
  planStatus: true,
  trialEndsAt: true,
  compedUntil: true,
  payoutStatus: true,
  payoutAccountId: true,
} as const;

async function paymentInstructor(slug: string) {
  const instructor = await prisma.instructor.findFirst({
    where: { slug, user: LIVE_ACCOUNT },
    select: instructorSelect,
  });
  if (!instructor) return { error: "This page could not be found." } as const;
  const blocked = accessBlockedReason(instructor);
  if (blocked) return { error: blocked } as const;
  if (payoutProviderForCurrency(instructor.currency) !== "PAYSTACK") {
    return { error: "Payments for this currency aren't available yet." } as const;
  }
  if (instructor.payoutStatus !== "CONNECTED" || !instructor.payoutAccountId) {
    return { error: "This instructor hasn't finished setting up payments yet." } as const;
  }
  return { instructor, subaccount: instructor.payoutAccountId } as const;
}

async function startCheckout(input: {
  slug: string;
  subaccount: string;
  passId: string;
  email: string;
  amount: number;
  currency: Parameters<typeof initializeTransaction>[0]["currency"];
}): Promise<{ ok: true; authorizationUrl: string } | Fail> {
  try {
    const { authorizationUrl, reference } = await initializeTransaction({
      email: input.email,
      amount: input.amount,
      currency: input.currency,
      subaccount: input.subaccount,
      callbackUrl: passesUrl(input.slug),
      metadata: { passId: input.passId },
    });
    await prisma.pass.update({
      where: { id: input.passId },
      data: { paystackReference: reference },
    });
    return { ok: true, authorizationUrl };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof PaystackError ? err.message : "Couldn't start payment. Please try again.",
    };
  }
}

const buySchema = z.object({
  slug: z.string().trim().min(1),
  productId: z.string().min(1),
  name: z.string().trim().min(1, "Please enter your name.").max(200),
  email: z.string().trim().email("Please enter a valid email."),
  phone: z.string().trim().max(40).optional(),
  website: z.string().optional(), // honeypot
});

export async function buyPass(
  input: z.input<typeof buySchema>,
): Promise<{ ok: true; authorizationUrl: string } | Fail> {
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }
  if (parsed.data.website) return { ok: false, error: "Please try again." };

  const ready = await paymentInstructor(parsed.data.slug);
  if ("error" in ready) return { ok: false, error: ready.error };
  const { instructor, subaccount } = ready;

  const product = await prisma.passProduct.findFirst({
    where: { id: parsed.data.productId, instructorId: instructor.id, active: true },
  });
  if (!product || (product.kind === "MEMBERSHIP" && !canUseProOffers(instructor))) {
    return { ok: false, error: "This option isn't available right now." };
  }

  const email = parsed.data.email.toLowerCase();
  const pass = await prisma.pass.create({
    data: {
      productId: product.id,
      instructorId: instructor.id,
      studentName: parsed.data.name,
      studentEmail: email,
      studentPhone: parsed.data.phone || null,
      kind: product.kind,
      name: product.name,
      credits: product.credits,
      amount: product.price,
      currency: instructor.currency,
    },
  });

  return startCheckout({
    slug: instructor.slug,
    subaccount,
    passId: pass.id,
    email,
    amount: product.price,
    currency: instructor.currency,
  });
}

// The renewal link in the reminder email. The pass id in the link is the
// only key needed — it starts a payment for the same student, nothing more.
export async function renewMembership(input: {
  slug: string;
  passId: string;
}): Promise<{ ok: true; authorizationUrl: string } | Fail> {
  const ready = await paymentInstructor(input.slug);
  if ("error" in ready) return { ok: false, error: ready.error };
  const { instructor, subaccount } = ready;

  const previous = await prisma.pass.findFirst({
    where: {
      id: input.passId,
      instructorId: instructor.id,
      kind: "MEMBERSHIP",
      paymentStatus: "PAID",
    },
    include: { product: true },
  });
  if (!previous || !previous.product.active || !canUseProOffers(instructor)) {
    return {
      ok: false,
      error: "This membership can't be renewed online. Contact your instructor.",
    };
  }

  const pass = await prisma.pass.create({
    data: {
      productId: previous.productId,
      instructorId: instructor.id,
      studentName: previous.studentName,
      studentEmail: previous.studentEmail,
      studentPhone: previous.studentPhone,
      kind: "MEMBERSHIP",
      name: previous.product.name,
      credits: previous.product.credits,
      amount: previous.product.price,
      currency: instructor.currency,
    },
  });

  return startCheckout({
    slug: instructor.slug,
    subaccount,
    passId: pass.id,
    email: pass.studentEmail,
    amount: pass.amount,
    currency: instructor.currency,
  });
}

export async function verifyPassPurchase(
  reference: string,
): Promise<{ ok: true; name: string; email: string } | Fail> {
  const pass = await prisma.pass.findUnique({ where: { paystackReference: reference } });
  if (!pass) return { ok: false, error: "This payment could not be found." };
  if (pass.paymentStatus !== "PAID") {
    try {
      const result = await verifyTransaction(reference);
      if (result.status !== "success") {
        return { ok: false, error: "Payment wasn't completed. You can try again." };
      }
      await finalizePassPurchase({
        passId: pass.id,
        paystackFee: result.fees !== null ? result.fees / 100 : null,
      });
    } catch (err) {
      return {
        ok: false,
        error: err instanceof PaystackError ? err.message : "Couldn't confirm payment.",
      };
    }
  }
  return { ok: true, name: pass.name, email: pass.studentEmail };
}

const RESEND_WAIT_MS = 45_000;

// Always answers "sent" so the form never reveals whether an email has a
// pass. Only actually emails a code when there is one to use.
export async function requestPassCode(input: {
  slug: string;
  email: string;
}): Promise<{ ok: true } | Fail> {
  const email = input.email.trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) {
    return { ok: false, error: "Please enter a valid email." };
  }
  const instructor = await prisma.instructor.findFirst({
    where: { slug: input.slug, user: LIVE_ACCOUNT },
    select: { id: true, name: true },
  });
  if (!instructor) return { ok: false, error: "This page could not be found." };

  const hasPass = await prisma.pass.count({
    where: { instructorId: instructor.id, studentEmail: email, paymentStatus: "PAID" },
  });
  if (!hasPass) return { ok: true };

  const recent = await prisma.studentCode.findUnique({
    where: { instructorId_email: { instructorId: instructor.id, email } },
  });
  // Same expiry window as createStudentCode: a code made under 45s ago.
  if (recent && recent.expiresAt.getTime() - Date.now() > 10 * 60_000 - RESEND_WAIT_MS) {
    return { ok: true };
  }

  const code = await createStudentCode(instructor.id, email);
  await sendStudentCodeEmail({ to: email, code, instructorName: instructor.name }).catch(
    (err: unknown) => console.error("Failed to send student code:", err),
  );
  return { ok: true };
}

export type MyPass = {
  id: string;
  name: string;
  kind: "PACK" | "MEMBERSHIP";
  credits: number | null;
  used: number;
  startsAt: string;
  expiresAt: string;
  active: boolean;
  upcoming: { id: string; className: string; startAt: string; timezone: string }[];
};

export async function getMyPasses(input: {
  slug: string;
  email: string;
  code: string;
}): Promise<{ ok: true; passes: MyPass[] } | Fail> {
  const email = input.email.trim().toLowerCase();
  const instructor = await prisma.instructor.findFirst({
    where: { slug: input.slug, user: LIVE_ACCOUNT },
    select: { id: true },
  });
  if (!instructor || !(await checkStudentCode(instructor.id, email, input.code))) {
    return { ok: false, error: "That code didn't work. Check it, or ask for a new one." };
  }

  const now = new Date();
  const passes = await prisma.pass.findMany({
    where: {
      instructorId: instructor.id,
      studentEmail: email,
      paymentStatus: "PAID",
      // Recently ended ones too, so a student sees why a pass stopped working.
      expiresAt: { gt: new Date(now.getTime() - 60 * 86_400_000) },
    },
    include: {
      bookings: {
        where: { status: "CONFIRMED" },
        select: { id: true, class: { select: { name: true, startAt: true, timezone: true } } },
      },
      _count: { select: { bookings: true } },
    },
    orderBy: { expiresAt: "desc" },
  });

  return {
    ok: true,
    passes: passes.map((p) => ({
      id: p.id,
      name: p.name,
      kind: p.kind,
      credits: p.credits,
      used: p._count.bookings,
      startsAt: p.startsAt!.toISOString(),
      expiresAt: p.expiresAt!.toISOString(),
      active: p.startsAt! <= now && p.expiresAt! > now,
      upcoming: p.bookings
        .filter((b) => b.class.startAt > now)
        .map((b) => ({
          id: b.id,
          className: b.class.name,
          startAt: b.class.startAt.toISOString(),
          timezone: b.class.timezone,
        })),
    })),
  };
}
