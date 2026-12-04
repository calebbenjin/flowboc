"use server";

import { canUseProOffers } from "@/lib/offer-access";
import { newsletterButtonVisible } from "@/lib/newsletter/access";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { recordCheckoutNewsletterConsent } from "@/lib/newsletter/subscribe";
import { prisma } from "@/lib/db";
import { LIVE_ACCOUNT } from "@/lib/account-status";
import { sendVideoCallBookingEmail, sendInstructorNewVideoCallBookingEmail } from "@/lib/email";
import { finalizeVideoCallPayment } from "@/lib/video-call-booking";
import { finalizeEbookPurchase } from "@/lib/ebook-purchase";
import { payoutProviderForCurrency } from "@/lib/payout";
import { initializeTransaction, verifyTransaction, PaystackError } from "@/lib/paystack";
import { siteUrl } from "@/lib/site";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function joinWaitlist(input: {
  slug: string;
  classId: string;
  name: string;
  email: string;
}): Promise<ActionResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name || !email) {
    return { ok: false, error: "Please enter your name and email." };
  }

  const cls = await prisma.yogaClass.findFirst({
    where: { id: input.classId, instructor: { user: LIVE_ACCOUNT } },
    include: { instructor: { select: { slug: true } } },
  });

  if (!cls || cls.instructor.slug !== input.slug) {
    return { ok: false, error: "This class could not be found." };
  }

  await prisma.waitlistEntry.upsert({
    where: { classId_email: { classId: cls.id, email } },
    create: { classId: cls.id, name, email },
    update: { name },
  });

  return { ok: true };
}

const newsletterSchema = z.object({
  slug: z.string().trim().min(1),
  email: z.string().trim().email("Please enter a valid email."),
  name: z.string().trim().max(200).optional(),
  website: z.string().optional(), // honeypot — real users never fill this
});

const NEWSLETTER_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const NEWSLETTER_RATE_LIMIT_MAX_PER_WINDOW = 5;

async function getClientIp(): Promise<string | null> {
  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() ?? null;
}

export async function subscribeToNewsletter(input: {
  slug: string;
  email: string;
  name?: string;
  website?: string;
}): Promise<ActionResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  // Honeypot tripped — pretend success so bots don't learn to avoid it.
  if (parsed.data.website) return { ok: true };

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name || null;

  const instructor = await prisma.instructor.findFirst({
    where: { slug: parsed.data.slug, user: LIVE_ACCOUNT },
    select: {
      id: true,
      planTier: true,
      planStatus: true,
      trialEndsAt: true,
      compedUntil: true,
      newsletterEnabled: true,
    },
  });
  if (!instructor) return { ok: false, error: "This page could not be found." };
  if (!newsletterButtonVisible(instructor))
    return { ok: false, error: "Newsletter signup is not available on this page." };

  const ip = await getClientIp();
  const since = new Date(Date.now() - NEWSLETTER_RATE_LIMIT_WINDOW_MS);
  const recentCount = await prisma.newsletterSubscriber.count({
    where: {
      createdAt: { gte: since },
      OR: [{ email }, ...(ip ? [{ ip }] : [])],
    },
  });
  if (recentCount >= NEWSLETTER_RATE_LIMIT_MAX_PER_WINDOW) {
    return {
      ok: false,
      error: "You've signed up a few times already — please wait a bit before trying again.",
    };
  }

  await prisma.newsletterSubscriber.upsert({
    where: { instructorId_email: { instructorId: instructor.id, email } },
    create: {
      instructorId: instructor.id,
      email,
      name,
      ip,
      source: "public_signup_form",
      unsubscribeToken: randomBytes(24).toString("hex"),
    },
    update: {
      status: "SUBSCRIBED",
      source: "public_signup_form",
      subscribedAt: new Date(),
      unsubscribedAt: null,
      ...(name ? { name } : {}),
    },
  });

  return { ok: true };
}

const videoCallSchema = z.object({
  slug: z.string().trim().min(1),
  name: z.string().trim().min(1, "Please enter your name.").max(200),
  email: z.string().trim().email("Please enter a valid email."),
  website: z.string().optional(), // honeypot — real users never fill this
  newsletterOptIn: z.boolean().default(false),
});

const VIDEO_CALL_RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const VIDEO_CALL_RATE_LIMIT_MAX_PER_WINDOW = 3;

type BookVideoCallResult =
  ActionResult | { ok: true; meetingLink: string } | { ok: true; authorizationUrl: string };

export async function bookVideoCall(input: {
  slug: string;
  name: string;
  email: string;
  website?: string;
  newsletterOptIn?: boolean;
}): Promise<BookVideoCallResult> {
  const parsed = videoCallSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  // Honeypot tripped — pretend success so bots don't learn to avoid it.
  if (parsed.data.website) return { ok: true };

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();

  const instructor = await prisma.instructor.findFirst({
    where: { slug: parsed.data.slug, user: LIVE_ACCOUNT },
    select: {
      id: true,
      planTier: true,
      planStatus: true,
      trialEndsAt: true,
      compedUntil: true,
      slug: true,
      name: true,
      email: true,
      videoCallEnabled: true,
      videoCallTitle: true,
      videoCallPrice: true,
      consultationLink: true,
      currency: true,
      payoutStatus: true,
      payoutAccountId: true,
    },
  });
  if (!instructor) return { ok: false, error: "This page could not be found." };

  if (!canUseProOffers(instructor))
    return { ok: false, error: "This offer is not available right now." };

  const meetingLink = instructor.consultationLink;
  if (!instructor.videoCallEnabled || !meetingLink) {
    return { ok: false, error: "This video call isn't available to book right now." };
  }

  const since = new Date(Date.now() - VIDEO_CALL_RATE_LIMIT_WINDOW_MS);
  const recentCount = await prisma.videoCallBooking.count({
    where: { instructorId: instructor.id, studentEmail: email, createdAt: { gte: since } },
  });
  if (recentCount >= VIDEO_CALL_RATE_LIMIT_MAX_PER_WINDOW) {
    return { ok: false, error: "You've already requested this — check your email." };
  }

  const price = instructor.videoCallPrice ?? 0;
  const offerTitle = instructor.videoCallTitle || "Video Call";

  // Free — book and notify immediately, same as before.
  if (price === 0) {
    await prisma.$transaction(async (tx) => {
      const record = await tx.videoCallBooking.create({
        data: {
          instructorId: instructor.id,
          studentName: name,
          studentEmail: email,
          paymentStatus: "PAID",
        },
      });
      await recordCheckoutNewsletterConsent(tx, {
        instructorId: instructor.id,
        email,
        name,
        newsletterOptIn: parsed.data.newsletterOptIn,
        source: "video_call_checkout",
      });
      return record;
    });

    await sendVideoCallBookingEmail({
      to: email,
      studentName: name,
      instructorName: instructor.name,
      instructorEmail: instructor.email,
      offerTitle,
      meetingLink,
      amount: null,
      currency: null,
    }).catch((err: unknown) => console.error("Failed to send student video call email:", err));

    await sendInstructorNewVideoCallBookingEmail({
      to: instructor.email,
      studentName: name,
      studentEmail: email,
      offerTitle,
      amount: null,
      currency: null,
    }).catch((err: unknown) =>
      console.error("Failed to send instructor video call notification:", err),
    );

    return { ok: true, meetingLink };
  }

  // Paid — hold the booking as PENDING and send the student to Paystack
  // checkout. It's only confirmed (and the student/instructor emailed) once
  // payment actually clears — see finalizeVideoCallPayment, called from
  // verifyVideoCallPayment below and from the Paystack webhook.
  if (payoutProviderForCurrency(instructor.currency) !== "PAYSTACK") {
    return { ok: false, error: "Payments for this instructor's currency aren't available yet." };
  }
  if (instructor.payoutStatus !== "CONNECTED" || !instructor.payoutAccountId) {
    return { ok: false, error: "This instructor hasn't finished setting up payments yet." };
  }

  const booking = await prisma.$transaction(async (tx) => {
    const record = await tx.videoCallBooking.create({
      data: {
        instructorId: instructor.id,
        studentName: name,
        studentEmail: email,
        amount: price,
        currency: instructor.currency,
        paymentStatus: "PENDING",
      },
    });
    await recordCheckoutNewsletterConsent(tx, {
      instructorId: instructor.id,
      email,
      name,
      newsletterOptIn: parsed.data.newsletterOptIn,
      source: "video_call_checkout",
    });
    return record;
  });

  try {
    const { authorizationUrl, reference } = await initializeTransaction({
      email,
      amount: price,
      currency: instructor.currency,
      subaccount: instructor.payoutAccountId,
      callbackUrl: `${siteUrl}/${instructor.slug}`,
      metadata: { videoCallBookingId: booking.id },
    });

    await prisma.videoCallBooking.update({
      where: { id: booking.id },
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

type VerifyVideoCallResult =
  { ok: true; meetingLink: string; offerTitle: string } | { ok: false; error: string };

// Mirrors verifyPayment in src/app/[slug]/book/[classId]/actions.ts — gives
// the student's browser instant feedback on return from Paystack checkout,
// while the webhook (src/app/api/webhooks/paystack/route.ts) remains the
// authoritative confirmation that doesn't depend on them making it back.
export async function verifyVideoCallPayment(reference: string): Promise<VerifyVideoCallResult> {
  const booking = await prisma.videoCallBooking.findUnique({
    where: { paystackReference: reference },
  });
  if (!booking) return { ok: false, error: "This payment could not be found." };

  if (booking.paymentStatus === "PAID") {
    const result = await finalizeVideoCallPayment({ bookingId: booking.id, paystackFee: null });
    return result
      ? { ok: true, meetingLink: result.meetingLink, offerTitle: result.offerTitle }
      : { ok: false, error: "This booking could not be found." };
  }

  try {
    const verified = await verifyTransaction(reference);
    if (verified.status !== "success") {
      await prisma.videoCallBooking.update({
        where: { id: booking.id },
        data: { paymentStatus: "FAILED" },
      });
      return { ok: false, error: "Payment wasn't completed. You can try again." };
    }

    const result = await finalizeVideoCallPayment({
      bookingId: booking.id,
      paystackFee: verified.fees !== null ? verified.fees / 100 : null,
    });
    return result
      ? { ok: true, meetingLink: result.meetingLink, offerTitle: result.offerTitle }
      : { ok: false, error: "This booking could not be found." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof PaystackError ? err.message : "Couldn't confirm payment.",
    };
  }
}

const ebookSchema = z.object({
  slug: z.string().trim().min(1),
  name: z.string().trim().min(1, "Please enter your name.").max(200),
  email: z.string().trim().email("Please enter a valid email."),
  website: z.string().optional(), // honeypot — real users never fill this
  newsletterOptIn: z.boolean().default(false),
});

const EBOOK_RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const EBOOK_RATE_LIMIT_MAX_PER_WINDOW = 3;

type BuyEbookResult =
  ActionResult | { ok: true; downloadUrl: string } | { ok: true; authorizationUrl: string };

export async function buyEbook(input: {
  slug: string;
  name: string;
  email: string;
  website?: string;
  newsletterOptIn?: boolean;
}): Promise<BuyEbookResult> {
  const parsed = ebookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  // Honeypot tripped — pretend success so bots don't learn to avoid it.
  if (parsed.data.website) return { ok: true };

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();

  const instructor = await prisma.instructor.findFirst({
    where: { slug: parsed.data.slug, user: LIVE_ACCOUNT },
    select: {
      id: true,
      planTier: true,
      planStatus: true,
      trialEndsAt: true,
      compedUntil: true,
      slug: true,
      name: true,
      email: true,
      ebookEnabled: true,
      ebookTitle: true,
      ebookPrice: true,
      ebookFileUrl: true,
      currency: true,
      payoutStatus: true,
      payoutAccountId: true,
    },
  });
  if (!instructor) return { ok: false, error: "This page could not be found." };

  if (!canUseProOffers(instructor))
    return { ok: false, error: "This offer is not available right now." };

  if (!instructor.ebookEnabled || !instructor.ebookFileUrl) {
    return { ok: false, error: "This ebook isn't available right now." };
  }

  const since = new Date(Date.now() - EBOOK_RATE_LIMIT_WINDOW_MS);
  const recentCount = await prisma.ebookPurchase.count({
    where: { instructorId: instructor.id, buyerEmail: email, createdAt: { gte: since } },
  });
  if (recentCount >= EBOOK_RATE_LIMIT_MAX_PER_WINDOW) {
    return { ok: false, error: "You've already requested this — check your email." };
  }

  const price = instructor.ebookPrice ?? 0;
  const title = instructor.ebookTitle || "Ebook";

  // Free — unlock and notify immediately. Created PENDING (not PAID) so the
  // single finalizeEbookPurchase transition below is what actually fires
  // the "send emails" step — same idempotency guard the paid path relies
  // on, rather than duplicating email-sending here.
  if (price === 0) {
    const purchase = await prisma.$transaction(async (tx) => {
      const record = await tx.ebookPurchase.create({
        data: {
          instructorId: instructor.id,
          buyerName: name,
          buyerEmail: email,
          amount: 0,
          currency: instructor.currency,
          paymentStatus: "PENDING",
        },
      });
      await recordCheckoutNewsletterConsent(tx, {
        instructorId: instructor.id,
        email,
        name,
        newsletterOptIn: parsed.data.newsletterOptIn,
        source: "ebook_checkout",
      });
      return record;
    });

    const result = await finalizeEbookPurchase({ purchaseId: purchase.id, paystackFee: null });
    return result
      ? { ok: true, downloadUrl: result.downloadUrl }
      : { ok: false, error: "Couldn't unlock this ebook." };
  }

  // Paid — hold the purchase as PENDING and send the buyer to Paystack
  // checkout. Only unlocked once payment actually clears — see
  // finalizeEbookPurchase, called from verifyEbookPurchase below and from
  // the Paystack webhook.
  if (payoutProviderForCurrency(instructor.currency) !== "PAYSTACK") {
    return { ok: false, error: "Payments for this instructor's currency aren't available yet." };
  }
  if (instructor.payoutStatus !== "CONNECTED" || !instructor.payoutAccountId) {
    return { ok: false, error: "This instructor hasn't finished setting up payments yet." };
  }

  const purchase = await prisma.$transaction(async (tx) => {
    const record = await tx.ebookPurchase.create({
      data: {
        instructorId: instructor.id,
        buyerName: name,
        buyerEmail: email,
        amount: price,
        currency: instructor.currency,
        paymentStatus: "PENDING",
      },
    });
    await recordCheckoutNewsletterConsent(tx, {
      instructorId: instructor.id,
      email,
      name,
      newsletterOptIn: parsed.data.newsletterOptIn,
      source: "ebook_checkout",
    });
    return record;
  });

  try {
    const { authorizationUrl, reference } = await initializeTransaction({
      email,
      amount: price,
      currency: instructor.currency,
      subaccount: instructor.payoutAccountId,
      callbackUrl: `${siteUrl}/${instructor.slug}`,
      metadata: { ebookPurchaseId: purchase.id },
    });

    await prisma.ebookPurchase.update({
      where: { id: purchase.id },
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

type VerifyEbookResult = { ok: true; downloadUrl: string } | { ok: false; error: string };

export async function verifyEbookPurchase(reference: string): Promise<VerifyEbookResult> {
  const purchase = await prisma.ebookPurchase.findUnique({
    where: { paystackReference: reference },
  });
  if (!purchase) return { ok: false, error: "This payment could not be found." };

  if (purchase.paymentStatus === "PAID") {
    const result = await finalizeEbookPurchase({ purchaseId: purchase.id, paystackFee: null });
    return result
      ? { ok: true, downloadUrl: result.downloadUrl }
      : { ok: false, error: "This purchase could not be found." };
  }

  try {
    const verified = await verifyTransaction(reference);
    if (verified.status !== "success") {
      await prisma.ebookPurchase.update({
        where: { id: purchase.id },
        data: { paymentStatus: "FAILED" },
      });
      return { ok: false, error: "Payment wasn't completed. You can try again." };
    }

    const result = await finalizeEbookPurchase({
      purchaseId: purchase.id,
      paystackFee: verified.fees !== null ? verified.fees / 100 : null,
    });
    return result
      ? { ok: true, downloadUrl: result.downloadUrl }
      : { ok: false, error: "This purchase could not be found." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof PaystackError ? err.message : "Couldn't confirm payment.",
    };
  }
}
