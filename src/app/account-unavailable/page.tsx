import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accountBlockedReason } from "@/lib/account-status";
import { contactEmail } from "@/lib/site";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Account unavailable — Flowboc",
  robots: { index: false, follow: false },
};

// Where the dashboard and onboarding send a signed-in user whose account an
// admin has suspended or deleted.
export default async function AccountUnavailablePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { suspendedAt: true, suspendReason: true, deletedAt: true },
  });
  const reason = user ? accountBlockedReason(user) : "DELETED";
  if (!reason) redirect("/dashboard");

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="surface w-full max-w-md p-8 text-center">
        <h1 className="text-2xl">
          {reason === "SUSPENDED" ? "Your account is suspended" : "Your account has been closed"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {reason === "SUSPENDED"
            ? "Your dashboard and public booking page are offline for now."
            : "Your dashboard and public booking page are no longer available."}{" "}
          If you think this is a mistake, email us at{" "}
          <a href={`mailto:${contactEmail}`} className="text-foreground underline">
            {contactEmail}
          </a>
          .
        </p>
        {reason === "SUSPENDED" && user?.suspendReason ? (
          <p className="mt-4 rounded-lg bg-secondary px-4 py-3 text-left text-sm">
            <span className="text-muted-foreground">Reason: </span>
            {user.suspendReason}
          </p>
        ) : null}
        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/auth" });
          }}
        >
          <Button type="submit" variant="quiet">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}
