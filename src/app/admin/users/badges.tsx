import { cn } from "@/lib/utils";
import type { PlanStatus, PlanTier, Role } from "@/generated/prisma/enums";

const STATUS_STYLES: Record<PlanStatus, string> = {
  TRIALING: "bg-clay/12 text-clay",
  ACTIVE: "bg-success/15 text-success",
  PAST_DUE: "bg-destructive/10 text-destructive",
  COMPED: "bg-blue-500/10 text-blue-600",
  CANCELED: "bg-secondary text-muted-foreground",
};
const STATUS_LABELS: Record<PlanStatus, string> = {
  TRIALING: "Trialing",
  ACTIVE: "Active",
  PAST_DUE: "Past due",
  COMPED: "Comped",
  CANCELED: "Canceled",
};
const TIER_LABELS: Record<PlanTier, string> = {
  STARTER: "Starter",
  PRO: "Pro",
  PREMIUM: "Premium",
};

export function PlanBadge({ tier, status }: { tier: PlanTier; status: PlanStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
      <span className="font-medium">{TIER_LABELS[tier]}</span>
      <span className={cn("rounded-md px-2 py-0.5 font-medium", STATUS_STYLES[status])}>
        {STATUS_LABELS[status]}
      </span>
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return role === "ADMIN" ? (
    <span className="rounded-md bg-foreground px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-background">
      Admin
    </span>
  ) : null;
}

export function AccountStatusBadge({ status }: { status: "ACTIVE" | "SUSPENDED" | "DELETED" }) {
  if (status === "ACTIVE") return null;
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide",
        status === "SUSPENDED"
          ? "bg-amber-500/15 text-amber-700"
          : "bg-destructive/10 text-destructive",
      )}
    >
      {status === "SUSPENDED" ? "Suspended" : "Deleted"}
    </span>
  );
}
