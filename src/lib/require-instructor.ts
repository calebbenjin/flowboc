import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accountBlockedReason } from "@/lib/account-status";

export async function requireInstructor() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");
  const found = await prisma.instructor.findUnique({
    where: { userId: session.user.id },
    include: { user: { select: { suspendedAt: true, deletedAt: true } } },
  });
  if (!found) throw new Error("No instructor profile for this account");
  const { user, ...instructor } = found;
  if (accountBlockedReason(user)) throw new Error("This account has been suspended or closed");
  return instructor;
}
