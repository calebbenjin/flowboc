"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AccountStatusBadge, PlanBadge, RoleBadge } from "./badges";
import type { AdminUserRow } from "./queries";

const KIND_FILTERS = [
  { value: "ALL", label: "All users" },
  { value: "LIVE", label: "Page live" },
  { value: "ONBOARDING", label: "Still onboarding" },
  { value: "ADMIN", label: "Admins" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "DELETED", label: "Deleted" },
] as const;

const PLAN_FILTERS = ["ALL", "TRIALING", "ACTIVE", "PAST_DUE", "COMPED", "CANCELED"] as const;

export function AdminUsersClient({ users }: { users: AdminUserRow[] }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<(typeof KIND_FILTERS)[number]["value"]>("ALL");
  const [plan, setPlan] = useState<(typeof PLAN_FILTERS)[number]>("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (kind === "LIVE" && !u.instructor?.onboarded) return false;
      if (kind === "ONBOARDING" && u.instructor?.onboarded) return false;
      if (kind === "ADMIN" && u.role !== "ADMIN") return false;
      if (kind === "SUSPENDED" && u.accountStatus !== "SUSPENDED") return false;
      if (kind === "DELETED" && u.accountStatus !== "DELETED") return false;
      if (plan !== "ALL" && u.instructor?.planStatus !== plan) return false;
      if (!q) return true;
      return [u.email, u.name, u.instructor?.name, u.instructor?.slug].some((value) =>
        value?.toLowerCase().includes(q),
      );
    });
  }, [users, search, kind, plan]);

  const live = users.filter((u) => u.instructor?.onboarded && u.accountStatus === "ACTIVE").length;

  return (
    <div>
      <h1 className="text-3xl">Users</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {users.length} account{users.length === 1 ? "" : "s"} · {live} with a live page.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Input
          placeholder="Search name, email, or page…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KIND_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={plan} onValueChange={(v) => setPlan(v as typeof plan)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PLAN_FILTERS.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "ALL" ? "All plans" : s.replace("_", " ").toLowerCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="surface mt-4 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Page</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Classes</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((u) => (
              <TableRow key={u.id} className="relative">
                <TableCell>
                  {/* The link covers the whole row, so any cell opens the details. */}
                  <Link
                    href={`/admin/users/${u.id}`}
                    className="font-medium after:absolute after:inset-0 hover:underline"
                  >
                    {u.instructor?.name ?? u.name ?? u.email}
                  </Link>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    {u.email}
                    {u.role === "ADMIN" && <RoleBadge role={u.role} />}
                    <AccountStatusBadge status={u.accountStatus} />
                    {!u.verified && <span className="text-destructive">· unverified</span>}
                  </p>
                </TableCell>
                <TableCell className="text-sm">
                  {u.instructor ? (
                    <>
                      <p>/{u.instructor.slug}</p>
                      <p className="text-xs text-muted-foreground">
                        {u.instructor.onboarded ? "Live" : "Still onboarding"}
                      </p>
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">No page yet</span>
                  )}
                </TableCell>
                <TableCell>
                  {u.instructor ? (
                    <PlanBadge tier={u.instructor.planTier} status={u.instructor.planStatus} />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {u.instructor?.classCount ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  {u.createdAt.toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  No users match these filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
