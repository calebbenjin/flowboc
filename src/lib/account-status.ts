import type { Prisma } from "@/generated/prisma/client";

// A user an admin hasn't suspended or (soft) deleted. Public pages, bookings
// and sales only reach instructors whose account matches this.
export const LIVE_ACCOUNT = { suspendedAt: null, deletedAt: null } satisfies Prisma.UserWhereInput;

export function accountBlockedReason(user: {
  suspendedAt: Date | null;
  deletedAt: Date | null;
}): "SUSPENDED" | "DELETED" | null {
  if (user.deletedAt) return "DELETED";
  if (user.suspendedAt) return "SUSPENDED";
  return null;
}
