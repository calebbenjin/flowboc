"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { logAdminActivity } from "@/lib/admin-activity";
import { requireAdmin } from "@/lib/require-admin";

type ActionResult = { ok: true } | { ok: false; error: string };

// Loads the target and applies the rules every action shares: admins can't
// act on themselves or on other admins.
async function loadTarget(userId: string) {
  const admin = await requireAdmin();
  if (userId === admin.id) return { error: "You can't do this to your own account." } as const;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      suspendedAt: true,
      deletedAt: true,
      instructor: {
        select: {
          id: true,
          name: true,
          slug: true,
          planStatus: true,
          subscriptionProviderId: true,
        },
      },
    },
  });
  if (!user) return { error: "User not found." } as const;
  if (user.role === "ADMIN") return { error: "Admin accounts can't be changed here." } as const;
  return { user } as const;
}

type Target = Extract<Awaited<ReturnType<typeof loadTarget>>, { user: unknown }>["user"];

function label(user: Target) {
  return user.instructor?.name ?? user.email;
}

// A paying subscription keeps charging after the account is gone, so it has
// to be canceled in Billing (which also cancels it on Startbutton) first.
function hasLiveSubscription(user: Target) {
  const status = user.instructor?.planStatus;
  return (
    !!user.instructor?.subscriptionProviderId && (status === "ACTIVE" || status === "PAST_DUE")
  );
}

function refresh(user: Target) {
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${user.id}`);
  if (user.instructor) {
    revalidatePath(`/${user.instructor.slug}`);
    revalidatePath(`/${user.instructor.slug}/classes`);
    revalidatePath(`/${user.instructor.slug}/passes`);
  }
}

export async function suspendUser(input: {
  userId: string;
  reason: string;
}): Promise<ActionResult> {
  const target = await loadTarget(input.userId);
  if ("error" in target) return { ok: false, error: target.error };
  const { user } = target;
  if (user.deletedAt) return { ok: false, error: "This account is deleted. Restore it first." };
  if (user.suspendedAt) return { ok: false, error: "This account is already suspended." };

  const reason = input.reason.trim().slice(0, 500) || null;
  await prisma.user.update({
    where: { id: user.id },
    data: { suspendedAt: new Date(), suspendReason: reason },
  });
  await logAdminActivity({
    type: "USER_SUSPENDED",
    message: `Admin suspended ${label(user)}${reason ? ` — ${reason}` : ""}`,
    ...(user.instructor ? { instructorId: user.instructor.id } : {}),
  });
  refresh(user);
  return { ok: true };
}

export async function unsuspendUser(userId: string): Promise<ActionResult> {
  const target = await loadTarget(userId);
  if ("error" in target) return { ok: false, error: target.error };
  const { user } = target;
  if (!user.suspendedAt) return { ok: false, error: "This account isn't suspended." };

  await prisma.user.update({
    where: { id: user.id },
    data: { suspendedAt: null, suspendReason: null },
  });
  await logAdminActivity({
    type: "USER_UNSUSPENDED",
    message: `Admin lifted the suspension on ${label(user)}`,
    ...(user.instructor ? { instructorId: user.instructor.id } : {}),
  });
  refresh(user);
  return { ok: true };
}

export async function softDeleteUser(userId: string): Promise<ActionResult> {
  const target = await loadTarget(userId);
  if ("error" in target) return { ok: false, error: target.error };
  const { user } = target;
  if (user.deletedAt) return { ok: false, error: "This account is already deleted." };
  if (hasLiveSubscription(user)) {
    return {
      ok: false,
      error: "Cancel their subscription in Billing first, so they stop being charged.",
    };
  }

  await prisma.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } });
  await logAdminActivity({
    type: "USER_DELETED",
    message: `Admin deleted ${label(user)} (can be restored)`,
    ...(user.instructor ? { instructorId: user.instructor.id } : {}),
  });
  refresh(user);
  return { ok: true };
}

export async function restoreUser(userId: string): Promise<ActionResult> {
  const target = await loadTarget(userId);
  if ("error" in target) return { ok: false, error: target.error };
  const { user } = target;
  if (!user.deletedAt) return { ok: false, error: "This account isn't deleted." };

  await prisma.user.update({ where: { id: user.id }, data: { deletedAt: null } });
  await logAdminActivity({
    type: "USER_RESTORED",
    message: `Admin restored ${label(user)}`,
    ...(user.instructor ? { instructorId: user.instructor.id } : {}),
  });
  refresh(user);
  return { ok: true };
}

// Permanent: removes the User row and, through cascades, their page,
// classes, bookings, sales history, subscribers and referrals.
export async function hardDeleteUser(input: {
  userId: string;
  confirmEmail: string;
}): Promise<ActionResult> {
  const target = await loadTarget(input.userId);
  if ("error" in target) return { ok: false, error: target.error };
  const { user } = target;
  if (input.confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    return { ok: false, error: "The email you typed doesn't match this account." };
  }
  if (hasLiveSubscription(user)) {
    return {
      ok: false,
      error: "Cancel their subscription in Billing first, so they stop being charged.",
    };
  }

  await prisma.$transaction(async (tx) => {
    // Pass → PassProduct is NO ACTION, so clear sold passes before the
    // cascade removes the products they point at.
    if (user.instructor) await tx.pass.deleteMany({ where: { instructorId: user.instructor.id } });
    await tx.user.delete({ where: { id: user.id } });
  });
  // Logged without an instructor link, since that row is gone now.
  await logAdminActivity({
    type: "USER_HARD_DELETED",
    message: `Admin permanently deleted ${label(user)} (${user.email})`,
  });
  refresh(user);
  return { ok: true };
}
