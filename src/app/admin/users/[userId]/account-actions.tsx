"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  hardDeleteUser,
  restoreUser,
  softDeleteUser,
  suspendUser,
  unsuspendUser,
} from "../actions";

type Dialogs = "suspend" | "unsuspend" | "delete" | "restore" | "hard-delete" | null;

export function AccountActions({
  userId,
  email,
  name,
  status,
  suspendReason,
  hasLiveSubscription,
}: {
  userId: string;
  email: string;
  name: string;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  suspendReason: string | null;
  hasLiveSubscription: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Dialogs>(null);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");

  async function run(
    action: () => Promise<{ ok: true } | { ok: false; error: string }>,
    success: string,
    after?: () => void,
  ) {
    setPending(true);
    try {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(success);
      setOpen(null);
      if (after) after();
      else router.refresh();
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  const close = (next: boolean) => {
    if (!next && !pending) setOpen(null);
  };

  return (
    <section className="surface p-5">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
        Account actions
      </h2>

      {status === "SUSPENDED" ? (
        <p className="mt-3 text-sm">
          Suspended. They can&apos;t sign in and their page is offline.
          {suspendReason ? (
            <span className="text-muted-foreground"> Reason: {suspendReason}</span>
          ) : null}
        </p>
      ) : null}
      {status === "DELETED" ? (
        <p className="mt-3 text-sm">
          Deleted. Everything is kept, so you can restore the account. Their page is offline.
        </p>
      ) : null}

      <div className="mt-4 divide-y divide-border">
        {status !== "DELETED" ? (
          <ActionRow
            title={status === "SUSPENDED" ? "Lift suspension" : "Suspend"}
            body={
              status === "SUSPENDED"
                ? "They can sign in again and their page comes back online."
                : "Blocks sign-in and takes their page offline. Their data and plan stay as they are."
            }
          >
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                setReason("");
                setOpen(status === "SUSPENDED" ? "unsuspend" : "suspend");
              }}
            >
              {status === "SUSPENDED" ? "Lift suspension" : "Suspend"}
            </Button>
          </ActionRow>
        ) : null}

        <ActionRow
          title={status === "DELETED" ? "Restore account" : "Delete account"}
          body={
            status === "DELETED"
              ? "Brings the account and page back exactly as they were."
              : "Closes the account and takes the page offline, but keeps all data so it can be restored."
          }
        >
          <Button
            variant="quiet"
            size="sm"
            className={status === "DELETED" ? undefined : "text-destructive hover:text-destructive"}
            onClick={() => setOpen(status === "DELETED" ? "restore" : "delete")}
          >
            {status === "DELETED" ? "Restore" : "Delete"}
          </Button>
        </ActionRow>

        <ActionRow
          title="Delete permanently"
          body="Removes the account, page, classes, bookings, sales history and subscribers for good. This can't be undone."
        >
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setConfirmEmail("");
              setOpen("hard-delete");
            }}
          >
            Delete permanently
          </Button>
        </ActionRow>
      </div>

      <Dialog open={open === "suspend"} onOpenChange={close}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {name}?</DialogTitle>
            <DialogDescription>
              They&apos;ll be signed out of the dashboard and their public page goes offline until
              you lift the suspension.
              {hasLiveSubscription
                ? " Their subscription keeps billing; cancel it in Billing if it should stop."
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="suspend-reason">Reason (shown to them)</Label>
            <Textarea
              id="suspend-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Payment dispute under review"
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <Button variant="quiet" onClick={() => setOpen(null)} disabled={pending}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                void run(() => suspendUser({ userId, reason }), `${name} is suspended`)
              }
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null} Suspend
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SimpleConfirm
        open={open === "unsuspend"}
        onOpenChange={close}
        title={`Lift ${name}'s suspension?`}
        body="They can sign in again and their public page comes back online."
        confirm="Lift suspension"
        pending={pending}
        onConfirm={() => void run(() => unsuspendUser(userId), "Suspension lifted")}
      />

      <SimpleConfirm
        open={open === "delete"}
        onOpenChange={close}
        title={`Delete ${name}'s account?`}
        body={
          hasLiveSubscription
            ? "They still have a paying subscription. Cancel it in Billing first, then delete the account."
            : "They can't sign in and their page goes offline. All their data is kept, so you can restore the account later."
        }
        confirm="Delete account"
        destructive
        pending={pending}
        disabled={hasLiveSubscription}
        onConfirm={() => void run(() => softDeleteUser(userId), "Account deleted")}
      />

      <SimpleConfirm
        open={open === "restore"}
        onOpenChange={close}
        title={`Restore ${name}'s account?`}
        body="The account and public page come back exactly as they were."
        confirm="Restore"
        pending={pending}
        onConfirm={() => void run(() => restoreUser(userId), "Account restored")}
      />

      <Dialog open={open === "hard-delete"} onOpenChange={close}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Permanently delete {name}?</DialogTitle>
            <DialogDescription>
              This removes the account, public page, classes, bookings, sales history, newsletter
              subscribers and referrals. It can&apos;t be undone.
              {hasLiveSubscription
                ? " They still have a paying subscription; cancel it in Billing first."
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-email">
              Type <span className="font-medium text-foreground">{email}</span> to confirm
            </Label>
            <Input
              id="confirm-email"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button variant="quiet" onClick={() => setOpen(null)} disabled={pending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={
                pending ||
                hasLiveSubscription ||
                confirmEmail.trim().toLowerCase() !== email.toLowerCase()
              }
              onClick={() =>
                void run(
                  () => hardDeleteUser({ userId, confirmEmail }),
                  `${name} was permanently deleted`,
                  () => router.push("/admin/users"),
                )
              }
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null} Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ActionRow({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 max-w-md">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{body}</p>
      </div>
      {children}
    </div>
  );
}

function SimpleConfirm({
  open,
  onOpenChange,
  title,
  body,
  confirm,
  destructive = false,
  disabled = false,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirm: string;
  destructive?: boolean;
  disabled?: boolean;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="quiet" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending || disabled}
            onClick={onConfirm}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
