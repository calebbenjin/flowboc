import "server-only";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/require-admin";
import { accountBlockedReason } from "@/lib/account-status";
import type {
  CurrencyCode,
  PayoutStatus,
  PlanStatus,
  PlanTier,
  Role,
} from "@/generated/prisma/enums";

export type AccountStatus = "ACTIVE" | "SUSPENDED" | "DELETED";

function accountStatus(user: { suspendedAt: Date | null; deletedAt: Date | null }): AccountStatus {
  return accountBlockedReason(user) ?? "ACTIVE";
}

export type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  verified: boolean;
  signInMethod: "PASSWORD" | "GOOGLE";
  accountStatus: AccountStatus;
  createdAt: Date;
  instructor: {
    name: string;
    slug: string;
    onboarded: boolean;
    planTier: PlanTier;
    planStatus: PlanStatus;
    classCount: number;
  } | null;
};

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  await requireAdmin();
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      hashedPassword: true,
      suspendedAt: true,
      deletedAt: true,
      createdAt: true,
      instructor: {
        select: {
          name: true,
          slug: true,
          onboardingCompletedAt: true,
          planTier: true,
          planStatus: true,
          _count: { select: { classes: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    verified: u.emailVerifiedAt !== null,
    // Google sign-in accounts never set a password (see src/lib/auth.ts).
    signInMethod: u.hashedPassword ? "PASSWORD" : "GOOGLE",
    accountStatus: accountStatus(u),
    createdAt: u.createdAt,
    instructor: u.instructor
      ? {
          name: u.instructor.name,
          slug: u.instructor.slug,
          onboarded: u.instructor.onboardingCompletedAt !== null,
          planTier: u.instructor.planTier,
          planStatus: u.instructor.planStatus,
          classCount: u.instructor._count.classes,
        }
      : null,
  }));
}

export type RevenueByCurrency = { currency: CurrencyCode; amount: number; count: number }[];

export type AdminUserDetail = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  emailVerifiedAt: Date | null;
  termsAcceptedAt: Date | null;
  signInMethod: "PASSWORD" | "GOOGLE";
  pendingPlanTier: PlanTier | null;
  suspendedAt: Date | null;
  suspendReason: string | null;
  deletedAt: Date | null;
  accountStatus: AccountStatus;
  createdAt: Date;
  updatedAt: Date;
  instructor: {
    id: string;
    name: string;
    slug: string;
    email: string;
    phone: string | null;
    location: string | null;
    timezone: string;
    currency: CurrencyCode;
    disciplines: string[];
    specialties: string[];
    pageTemplate: string;
    onboardingCompletedAt: Date | null;
    planTier: PlanTier;
    planStatus: PlanStatus;
    trialEndsAt: Date | null;
    compedUntil: Date | null;
    compNote: string | null;
    billingInterval: string | null;
    subscriptionRenewsAt: Date | null;
    subscriptionProviderId: string | null;
    payoutProvider: string;
    payoutStatus: PayoutStatus;
    payoutBankLabel: string | null;
    referralCode: string;
    referredBy: { name: string; slug: string; userId: string } | null;
    referralsMade: number;
    stats: {
      classes: number;
      upcomingClasses: number;
      bookings: number;
      subscribers: number;
      passesSold: number;
      pageViews: number;
      links: number;
    };
    revenue: RevenueByCurrency;
    activity: { id: string; type: string; message: string; createdAt: Date }[];
  } | null;
};

// Paid money in, per currency, across every kind of sale.
async function paidRevenue(instructorId: string): Promise<RevenueByCurrency> {
  const where = { instructorId, paymentStatus: "PAID" as const };
  const groups = await Promise.all([
    prisma.booking.groupBy({ by: ["currency"], where, _sum: { amount: true }, _count: true }),
    prisma.videoCallBooking.groupBy({
      by: ["currency"],
      where,
      _sum: { amount: true },
      _count: true,
    }),
    prisma.ebookPurchase.groupBy({ by: ["currency"], where, _sum: { amount: true }, _count: true }),
    prisma.pass.groupBy({ by: ["currency"], where, _sum: { amount: true }, _count: true }),
  ]);
  const totals = new Map<CurrencyCode, { amount: number; count: number }>();
  for (const group of groups.flat()) {
    if (!group.currency) continue;
    const current = totals.get(group.currency) ?? { amount: 0, count: 0 };
    current.amount += group._sum.amount ?? 0;
    current.count += group._count;
    totals.set(group.currency, current);
  }
  return [...totals].map(([currency, t]) => ({ currency, ...t }));
}

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail | null> {
  await requireAdmin();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerifiedAt: true,
      termsAcceptedAt: true,
      hashedPassword: true,
      pendingPlanTier: true,
      suspendedAt: true,
      suspendReason: true,
      deletedAt: true,
      createdAt: true,
      updatedAt: true,
      instructor: {
        select: {
          id: true,
          name: true,
          slug: true,
          email: true,
          phone: true,
          location: true,
          timezone: true,
          currency: true,
          disciplines: true,
          specialties: true,
          pageTemplate: true,
          onboardingCompletedAt: true,
          planTier: true,
          planStatus: true,
          trialEndsAt: true,
          compedUntil: true,
          compNote: true,
          billingInterval: true,
          subscriptionRenewsAt: true,
          subscriptionProviderId: true,
          payoutProvider: true,
          payoutStatus: true,
          payoutBankLabel: true,
          referralCode: true,
          referredBy: {
            select: {
              referrerInstructor: { select: { name: true, slug: true, userId: true } },
            },
          },
          _count: {
            select: {
              classes: true,
              newsletterSubscribers: { where: { status: "SUBSCRIBED" } },
              passes: { where: { paymentStatus: "PAID" } },
              pageViews: true,
              links: true,
              referralsMade: true,
            },
          },
        },
      },
    },
  });
  if (!user) return null;

  const { hashedPassword, instructor, ...account } = user;
  if (!instructor) {
    return {
      ...account,
      signInMethod: hashedPassword ? "PASSWORD" : "GOOGLE",
      accountStatus: accountStatus(account),
      instructor: null,
    };
  }

  const [upcomingClasses, bookings, revenue, activity] = await Promise.all([
    prisma.yogaClass.count({
      where: { instructorId: instructor.id, startAt: { gte: new Date() } },
    }),
    prisma.booking.count({ where: { instructorId: instructor.id, status: "CONFIRMED" } }),
    paidRevenue(instructor.id),
    prisma.adminActivityEvent.findMany({
      where: { instructorId: instructor.id },
      select: { id: true, type: true, message: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const { _count, referredBy, ...profile } = instructor;
  return {
    ...account,
    signInMethod: hashedPassword ? "PASSWORD" : "GOOGLE",
    accountStatus: accountStatus(account),
    instructor: {
      ...profile,
      referredBy: referredBy?.referrerInstructor ?? null,
      referralsMade: _count.referralsMade,
      stats: {
        classes: _count.classes,
        upcomingClasses,
        bookings,
        subscribers: _count.newsletterSubscribers,
        passesSold: _count.passes,
        pageViews: _count.pageViews,
        links: _count.links,
      },
      revenue,
      activity,
    },
  };
}
