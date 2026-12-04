import { createHash, randomInt } from "node:crypto";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import {
  sendInstructorNewPassSaleEmail,
  sendMembershipRenewalEmail,
  sendPassExpiringEmail,
  sendPassPurchaseEmail,
} from "@/lib/email";
import { siteUrl } from "@/lib/site";
import { payoutProviderForCurrency } from "@/lib/payout";
import type { CurrencyCode } from "@/generated/prisma/enums";

// Class packs and memberships. A pass is usable while it's paid, inside
// its dates and (for packs) has credits left. Credits used = bookings
// linked to the pass (see Booking.passId), so there's no counter to drift.

export const MEMBERSHIP_DAYS = 30;

// Passes are always paid online, which only works through Paystack today
// (NGN, GHS, ZAR, KES, XOF) with a connected payout account. USD/GBP/EUR
// instructors (Stripe) can't sell them until Stripe checkout exists.
export function canSellPasses(instructor: {
  currency: CurrencyCode;
  payoutStatus: string;
  payoutAccountId: string | null;
}): boolean {
  return (
    payoutProviderForCurrency(instructor.currency) === "PAYSTACK" &&
    instructor.payoutStatus === "CONNECTED" &&
    !!instructor.payoutAccountId
  );
}
const DAY_MS = 86_400_000;

type Db = Prisma.TransactionClient | typeof prisma;

export type UsablePass = {
  id: string;
  name: string;
  kind: "PACK" | "MEMBERSHIP";
  credits: number | null;
  used: number;
  left: number | null; // null = unlimited
  expiresAt: Date;
};

export async function usablePasses(
  db: Db,
  instructorId: string,
  email: string,
  at = new Date(),
): Promise<UsablePass[]> {
  const passes = await db.pass.findMany({
    where: {
      instructorId,
      studentEmail: email,
      paymentStatus: "PAID",
      startsAt: { lte: at },
      expiresAt: { gt: at },
    },
    include: { _count: { select: { bookings: true } } },
    orderBy: { expiresAt: "asc" },
  });
  return passes
    .map((p) => ({
      id: p.id,
      name: p.name,
      kind: p.kind,
      credits: p.credits,
      used: p._count.bookings,
      left: p.credits === null ? null : Math.max(0, p.credits - p._count.bookings),
      expiresAt: p.expiresAt!,
    }))
    .filter((p) => p.left === null || p.left > 0);
}

// Soonest-expiring first, so a student never loses credits they could have
// used.
export function pickPass(passes: UsablePass[]): UsablePass | undefined {
  return passes[0];
}

export function passBalanceLabel(pass: Pick<UsablePass, "left">): string {
  if (pass.left === null) return "Unlimited classes";
  return `${pass.left} ${pass.left === 1 ? "class" : "classes"} left`;
}

// A credit comes back when the class is cancelled, or when the booking is
// cancelled before the class's booking deadline. Later than that it stays
// used — the late-cancel rule.
export function creditReturns(cls: { startAt: Date; deadlineMinutesBeforeStart: number }): boolean {
  return Date.now() < cls.startAt.getTime() - cls.deadlineMinutesBeforeStart * 60_000;
}

// ---- Email codes ----------------------------------------------------------

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");

export async function createStudentCode(instructorId: string, email: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(code),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  };
  await prisma.studentCode.upsert({
    where: { instructorId_email: { instructorId, email } },
    create: { instructorId, email, ...data },
    update: data,
  });
  return code;
}

// Checks without using up the code, so the same code works for the rest of
// its 10 minutes (e.g. booking a class, then viewing passes).
export async function checkStudentCode(
  instructorId: string,
  email: string,
  code: string,
): Promise<boolean> {
  const row = await prisma.studentCode.findUnique({
    where: { instructorId_email: { instructorId, email } },
  });
  if (!row || row.expiresAt < new Date() || row.attempts >= MAX_ATTEMPTS) return false;
  if (row.codeHash === hashCode(code.trim())) return true;
  await prisma.studentCode.update({
    where: { id: row.id },
    data: { attempts: { increment: 1 } },
  });
  return false;
}

// ---- Purchases ------------------------------------------------------------

// A membership renewal starts when the student's current one ends, so
// renewing early never loses days.
export async function passStartDate(
  db: Db,
  input: { productId: string; email: string; kind: "PACK" | "MEMBERSHIP" },
): Promise<Date> {
  const now = new Date();
  if (input.kind !== "MEMBERSHIP") return now;
  const latest = await db.pass.findFirst({
    where: {
      productId: input.productId,
      studentEmail: input.email,
      paymentStatus: "PAID",
      expiresAt: { gt: now },
    },
    orderBy: { expiresAt: "desc" },
  });
  return latest?.expiresAt ?? now;
}

export function passesUrl(slug: string) {
  return `${siteUrl}/${slug}/passes`;
}

// Same "browser return and webhook converge on one idempotent finalizer"
// pattern as finalizeEbookPurchase. Dates are set here, at payment, so a
// pack's clock never starts before it's paid for.
export async function finalizePassPurchase(input: {
  passId: string;
  paystackFee: number | null;
}): Promise<void> {
  const pass = await prisma.pass.findUnique({
    where: { id: input.passId },
    include: { instructor: true, product: true },
  });
  if (!pass || pass.paymentStatus === "PAID") return;

  const startsAt = await passStartDate(prisma, {
    productId: pass.productId,
    email: pass.studentEmail,
    kind: pass.kind,
  });
  const expiresAt = new Date(startsAt.getTime() + pass.product.validityDays * DAY_MS);

  const updated = await prisma.pass.updateMany({
    where: { id: pass.id, paymentStatus: { not: "PAID" } },
    data: { paymentStatus: "PAID", paystackFee: input.paystackFee, startsAt, expiresAt },
  });
  // Lost the race to the other path — it sends the emails.
  if (updated.count === 0) return;

  await sendPassPurchaseEmail({
    to: pass.studentEmail,
    studentName: pass.studentName,
    instructorName: pass.instructor.name,
    passName: pass.name,
    credits: pass.credits,
    kind: pass.kind,
    startsAt,
    expiresAt,
    timezone: pass.instructor.timezone,
    amount: pass.amount,
    currency: pass.currency,
    bookUrl: `${siteUrl}/${pass.instructor.slug}`,
    passesUrl: passesUrl(pass.instructor.slug),
  }).catch((err: unknown) => console.error("Failed to send pass purchase email:", err));

  await sendInstructorNewPassSaleEmail({
    to: pass.instructor.email,
    studentName: pass.studentName,
    studentEmail: pass.studentEmail,
    passName: pass.name,
    amount: pass.amount,
    currency: pass.currency,
  }).catch((err: unknown) => console.error("Failed to send instructor pass sale email:", err));
}

// ---- Reminders (run from the daily /api/cron/reminders job) ---------------

const PACK_REMINDER_DAYS = 7;
const RENEWAL_REMINDER_DAYS = 3;

// One email per pass, ever (reminderSentAt): packs with classes left a week
// before they expire, memberships three days before they end, skipped if
// the student already renewed.
export async function sendPassReminders(): Promise<number> {
  const now = new Date();
  const passes = await prisma.pass.findMany({
    where: {
      paymentStatus: "PAID",
      reminderSentAt: null,
      expiresAt: {
        gt: now,
        lte: new Date(now.getTime() + PACK_REMINDER_DAYS * DAY_MS),
      },
    },
    include: {
      instructor: { select: { name: true, slug: true, timezone: true } },
      product: { select: { active: true, price: true } },
      _count: { select: { bookings: true } },
    },
  });

  let sent = 0;
  for (const pass of passes) {
    const expiresAt = pass.expiresAt!;
    const bookUrl = `${siteUrl}/${pass.instructor.slug}`;
    try {
      if (pass.kind === "PACK") {
        const left = (pass.credits ?? 0) - pass._count.bookings;
        if (left > 0) {
          await sendPassExpiringEmail({
            to: pass.studentEmail,
            studentName: pass.studentName,
            instructorName: pass.instructor.name,
            passName: pass.name,
            left,
            expiresAt,
            timezone: pass.instructor.timezone,
            bookUrl,
          });
          sent++;
        }
      } else {
        if (expiresAt.getTime() - now.getTime() > RENEWAL_REMINDER_DAYS * DAY_MS) continue;
        const renewed = await prisma.pass.count({
          where: {
            productId: pass.productId,
            studentEmail: pass.studentEmail,
            paymentStatus: "PAID",
            startsAt: { gte: expiresAt },
          },
        });
        if (!renewed && pass.product.active) {
          await sendMembershipRenewalEmail({
            to: pass.studentEmail,
            studentName: pass.studentName,
            instructorName: pass.instructor.name,
            passName: pass.name,
            amount: pass.product.price,
            currency: pass.currency,
            expiresAt,
            timezone: pass.instructor.timezone,
            renewUrl: `${passesUrl(pass.instructor.slug)}/renew/${pass.id}`,
          });
          sent++;
        }
      }
      await prisma.pass.update({ where: { id: pass.id }, data: { reminderSentAt: now } });
    } catch (err) {
      console.error(`Failed to send pass reminder for ${pass.id}:`, err);
    }
  }
  return sent;
}
