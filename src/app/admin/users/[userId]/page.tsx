import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { TransactionBrowser } from "@/components/TransactionBrowser";
import { getAdminInstructorTransactions } from "@/lib/transactions/queries";
import type { TransactionParams } from "@/lib/transactions/filters";
import { money } from "@/lib/demo";
import { getAdminUserDetail } from "../queries";
import { AccountStatusBadge, PlanBadge, RoleBadge } from "../badges";
import { requireAdmin } from "@/lib/require-admin";
import { AccountActions } from "./account-actions";

export const metadata: Metadata = { title: "User details — Flowboc admin" };

function formatDate(date: Date | null, withTime = false) {
  if (!date) return "—";
  return withTime ? date.toLocaleString() : date.toLocaleDateString();
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="surface p-5">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="surface p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl tabular-nums">{value}</p>
      {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<TransactionParams>;
}) {
  const { userId } = await params;
  const admin = await requireAdmin();
  const user = await getAdminUserDetail(userId);
  if (!user) notFound();
  const instructor = user.instructor;
  const query = await searchParams;
  const transactions = instructor
    ? await getAdminInstructorTransactions(instructor.id, query)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> All users
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-3xl">
              {instructor?.name ?? user.name ?? user.email}
              <RoleBadge role={user.role} />
              <AccountStatusBadge status={user.accountStatus} />
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
            {instructor ? (
              <div className="mt-2">
                <PlanBadge tier={instructor.planTier} status={instructor.planStatus} />
              </div>
            ) : null}
          </div>
          {instructor?.onboardingCompletedAt && user.accountStatus === "ACTIVE" ? (
            <a
              href={`/${instructor.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              View public page <ExternalLink className="size-3.5" />
            </a>
          ) : null}
        </div>
      </div>

      {instructor ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Classes"
            value={instructor.stats.classes}
            note={`${instructor.stats.upcomingClasses} upcoming`}
          />
          <Stat label="Confirmed bookings" value={instructor.stats.bookings} />
          <Stat label="Newsletter subscribers" value={instructor.stats.subscribers} />
          <Stat label="Page views" value={instructor.stats.pageViews} />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Account">
          <Facts
            rows={[
              [
                "User ID",
                <code key="id" className="text-xs">
                  {user.id}
                </code>,
              ],
              ["Role", user.role === "ADMIN" ? "Admin" : "User"],
              ["Signs in with", user.signInMethod === "GOOGLE" ? "Google" : "Email & password"],
              [
                "Email verified",
                user.emailVerifiedAt ? formatDate(user.emailVerifiedAt) : "Not verified",
              ],
              ["Accepted terms", formatDate(user.termsAcceptedAt)],
              ["Joined", formatDate(user.createdAt, true)],
              ["Last updated", formatDate(user.updatedAt, true)],
              ...(user.pendingPlanTier
                ? ([["Signed up for", user.pendingPlanTier.toLowerCase()]] as [string, ReactNode][])
                : []),
            ]}
          />
        </Section>

        {instructor ? (
          <Section title="Plan & payouts">
            <Facts
              rows={[
                [
                  "Plan",
                  <PlanBadge
                    key="plan"
                    tier={instructor.planTier}
                    status={instructor.planStatus}
                  />,
                ],
                ["Trial ends", formatDate(instructor.trialEndsAt)],
                [
                  "Comped",
                  instructor.planStatus === "COMPED"
                    ? `${instructor.compedUntil ? `Until ${formatDate(instructor.compedUntil)}` : "Indefinitely"}${
                        instructor.compNote ? ` — ${instructor.compNote}` : ""
                      }`
                    : "—",
                ],
                [
                  "Billing",
                  instructor.billingInterval
                    ? `${instructor.billingInterval.toLowerCase()} · renews ${formatDate(instructor.subscriptionRenewsAt)}`
                    : "—",
                ],
                [
                  "Payouts",
                  `${instructor.payoutStatus.replace("_", " ").toLowerCase()} · ${instructor.payoutProvider.toLowerCase()}${
                    instructor.payoutBankLabel ? ` · ${instructor.payoutBankLabel}` : ""
                  }`,
                ],
                [
                  "Manage",
                  <Link
                    key="billing"
                    href="/admin/billing"
                    className="underline underline-offset-2"
                  >
                    Extend trial or grant comp in Billing
                  </Link>,
                ],
              ]}
            />
          </Section>
        ) : (
          <Section title="Instructor page">
            <p className="text-sm text-muted-foreground">
              This account hasn&apos;t started onboarding, so there&apos;s no instructor page yet.
            </p>
          </Section>
        )}

        {instructor ? (
          <Section title="Instructor page">
            <Facts
              rows={[
                ["Page", `/${instructor.slug}`],
                [
                  "Onboarding",
                  instructor.onboardingCompletedAt
                    ? `Finished ${formatDate(instructor.onboardingCompletedAt)}`
                    : "Not finished",
                ],
                ["Template", instructor.pageTemplate.toLowerCase()],
                ["Contact email", instructor.email],
                ["Phone", instructor.phone ?? "—"],
                ["Location", instructor.location ?? "—"],
                ["Timezone", instructor.timezone],
                ["Currency", instructor.currency],
                [
                  "Teaches",
                  [...instructor.disciplines, ...instructor.specialties]
                    .map((d) => d.toLowerCase())
                    .join(", ") || "—",
                ],
                ["Custom links", instructor.stats.links],
              ]}
            />
          </Section>
        ) : null}

        {instructor ? (
          <Section title="Sales & referrals">
            <Facts
              rows={[
                [
                  "Paid revenue",
                  instructor.revenue.length > 0
                    ? instructor.revenue
                        .map((r) => `${money(r.amount, r.currency)} (${r.count} sales)`)
                        .join(" · ")
                    : "No paid sales yet",
                ],
                ["Passes sold", instructor.stats.passesSold],
                [
                  "Referral code",
                  <code key="code" className="text-xs">
                    {instructor.referralCode}
                  </code>,
                ],
                ["Instructors referred", instructor.referralsMade],
                [
                  "Referred by",
                  instructor.referredBy ? (
                    <Link
                      key="ref"
                      href={`/admin/users/${instructor.referredBy.userId}`}
                      className="underline underline-offset-2"
                    >
                      {instructor.referredBy.name}
                    </Link>
                  ) : (
                    "—"
                  ),
                ],
              ]}
            />
          </Section>
        ) : null}
      </div>

      {user.role !== "ADMIN" && user.id !== admin.id ? (
        <AccountActions
          userId={user.id}
          email={user.email}
          name={instructor?.name ?? user.name ?? user.email}
          status={user.accountStatus}
          suspendReason={user.suspendReason}
          hasLiveSubscription={
            !!instructor?.subscriptionProviderId &&
            (instructor.planStatus === "ACTIVE" || instructor.planStatus === "PAST_DUE")
          }
        />
      ) : null}

      {instructor ? (
        <Section title="Activity">
          {instructor.activity.length > 0 ? (
            <ul className="divide-y divide-border text-sm">
              {instructor.activity.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"
                >
                  <span>{event.message}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(event.createdAt, true)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
          )}
        </Section>
      ) : null}

      {instructor && transactions ? (
        <section id="transactions">
          <h2 className="text-2xl">Transactions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Classes, 1:1 sessions, ebooks and passes sold on this page.
          </p>
          <TransactionBrowser
            result={transactions}
            params={query}
            path={`/admin/users/${user.id}`}
          />
        </section>
      ) : null}
    </div>
  );
}
