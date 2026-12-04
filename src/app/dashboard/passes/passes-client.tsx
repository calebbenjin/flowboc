"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowRight, Copy, Layers, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProBadge } from "@/components/ProGate";
import { money, type CurrencyCode } from "@/lib/demo";
import { deletePassProduct, savePassProduct, setPassProductActive } from "./actions";

type Kind = "PACK" | "MEMBERSHIP";
type Product = {
  id: string;
  kind: Kind;
  name: string;
  credits: number | null;
  price: number;
  validityDays: number;
  active: boolean;
  activeCount: number;
};
type Draft = Omit<Product, "active" | "activeCount" | "id"> & { id?: string };

const VALIDITY_OPTIONS = [30, 60, 90, 180, 365];

const newDraft = (kind: Kind): Draft =>
  kind === "PACK"
    ? { kind, name: "10-class pack", credits: 10, price: 0, validityDays: 60 }
    : { kind, name: "Monthly unlimited", credits: null, price: 0, validityDays: 30 };

function includesLine(p: Pick<Product, "kind" | "credits" | "validityDays">) {
  if (p.kind === "MEMBERSHIP") {
    return p.credits === null ? "Unlimited classes a month" : `${p.credits} classes a month`;
  }
  return `${p.credits} classes · use within ${p.validityDays} days`;
}

export function PassesDashboard({
  currency,
  canSellMemberships,
  payoutReady,
  currencySupported,
  passesLink,
  products,
}: {
  currency: CurrencyCode;
  canSellMemberships: boolean;
  payoutReady: boolean;
  currencySupported: boolean;
  passesLink: string;
  products: Product[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const packs = products.filter((p) => p.kind === "PACK");
  const memberships = products.filter((p) => p.kind === "MEMBERSHIP");

  async function toggle(p: Product, active: boolean) {
    setBusyId(p.id);
    const result = await setPassProductActive(p.id, active);
    setBusyId(null);
    if (result.ok) {
      toast.success(active ? "Back on sale" : "Paused. Students who bought it can still use it.");
      router.refresh();
    } else toast.error(result.error);
  }

  async function remove(p: Product) {
    setBusyId(p.id);
    const result = await deletePassProduct(p.id);
    setBusyId(null);
    if (result.ok) {
      toast.success("Deleted");
      router.refresh();
    } else toast.error(result.error);
  }

  function section(kind: Kind, items: Product[]) {
    const isPack = kind === "PACK";
    const locked = !isPack && !canSellMemberships;
    const Icon = isPack ? Layers : Repeat;
    return (
      <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eeebff] text-[#6355ff]">
              <Icon className="size-[18px]" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="flex items-center gap-2 font-semibold">
                {isPack ? "Class packs" : "Memberships"}
                {!isPack ? <ProBadge /> : null}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isPack
                  ? "Students pay once for a set of classes, like 10 for the price of 8."
                  : "A monthly price for regulars. We email them a renewal link before each month ends."}
              </p>
            </div>
          </div>
          {locked ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/billing">
                Explore Pro <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setDraft(newDraft(kind))}>
              <Plus className="size-4" /> {isPack ? "New pack" : "New membership"}
            </Button>
          )}
        </div>

        {items.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-t border-border">
            {items.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {includesLine(p)} · {money(p.price, currency)}
                    {p.kind === "MEMBERSHIP" ? "/month" : ""}
                  </p>
                </div>
                <span className="text-sm text-muted-foreground">{p.activeCount} active</span>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={p.active}
                    disabled={busyId === p.id || (locked && !p.active)}
                    onCheckedChange={(checked) => void toggle(p, checked)}
                  />
                  On sale
                </label>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${p.name}`}
                    disabled={locked}
                    onClick={() => setDraft(p)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${p.name}`}
                    disabled={busyId === p.id}
                    onClick={() => void remove(p)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-24">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Packs & memberships</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Regulars pay once, then book any class with their email and choose “Use my pass”. Flowboc
          keeps count of what’s left.
        </p>
      </header>

      {!currencySupported ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Students can’t buy packs or memberships in {currency} yet. Online payments currently work
          in NGN, GHS, ZAR, KES and XOF. Your packs stay saved and hidden from students until then.
        </div>
      ) : !payoutReady ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Connect your payout account so students can pay for packs.{" "}
          <Link href="/dashboard/payouts" className="font-medium underline underline-offset-2">
            Set up payouts
          </Link>
        </div>
      ) : null}

      {section("PACK", packs)}
      {section("MEMBERSHIP", memberships)}

      {products.some((p) => p.active) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Share your packs page</p>
            <p className="truncate text-sm text-muted-foreground">{passesLink}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard.writeText(`https://${passesLink}`);
              toast.success("Link copied");
            }}
          >
            <Copy className="size-4" /> Copy link
          </Button>
        </div>
      ) : null}

      <div className="rounded-2xl bg-[#f6f3fb] p-4 text-sm text-[#4a4152]">
        <p className="font-medium">How cancellations work</p>
        <p className="mt-1 text-muted-foreground">
          If you cancel a class, or cancel someone’s booking before the booking deadline, the class
          goes back on their pass. A late cancel or a no-show uses it up.
        </p>
      </div>

      <ProductDialog
        draft={draft}
        currency={currency}
        onClose={() => setDraft(null)}
        onSaved={() => {
          setDraft(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function ProductDialog({
  draft,
  currency,
  onClose,
  onSaved,
}: {
  draft: Draft | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isPack = draft?.kind === "PACK";
  return (
    <Dialog open={draft !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {draft ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {draft.id ? "Edit" : "New"} {isPack ? "class pack" : "membership"}
              </DialogTitle>
              <DialogDescription>
                {isPack
                  ? "Covers all your classes. The clock starts when they buy."
                  : "Covers all your classes, for 30 days at a time."}
              </DialogDescription>
            </DialogHeader>
            <ProductForm
              key={draft.id ?? draft.kind}
              draft={draft}
              currency={currency}
              onSaved={onSaved}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ProductForm({
  draft,
  currency,
  onSaved,
}: {
  draft: Draft;
  currency: CurrencyCode;
  onSaved: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [unlimited, setUnlimited] = useState(draft.credits === null);
  const isPack = draft.kind === "PACK";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const num = (key: string) => Number(String(form.get(key) ?? "").replace(/[^\d]/g, ""));
    setPending(true);
    try {
      const result = await savePassProduct({
        ...(draft.id ? { id: draft.id } : {}),
        kind: draft.kind,
        name: String(form.get("name") ?? ""),
        credits: isPack ? num("credits") : unlimited ? null : num("credits"),
        price: num("price"),
        validityDays: isPack ? num("validityDays") : 30,
      });
      if (result.ok) {
        toast.success(draft.id ? "Saved" : "On sale now");
        onSaved();
      } else toast.error(result.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
      <div className="space-y-2">
        <Label htmlFor="pp-name">Name</Label>
        <Input id="pp-name" name="name" defaultValue={draft.name} maxLength={80} required />
      </div>
      {isPack ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="pp-credits">Classes</Label>
            <Input
              id="pp-credits"
              name="credits"
              inputMode="numeric"
              defaultValue={draft.credits ?? 10}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pp-valid">Use within</Label>
            <select
              id="pp-valid"
              name="validityDays"
              defaultValue={VALIDITY_OPTIONS.includes(draft.validityDays) ? draft.validityDays : 60}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              {VALIDITY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d === 365 ? "1 year" : `${d} days`}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 text-sm">
            Unlimited classes
            <Switch checked={unlimited} onCheckedChange={setUnlimited} />
          </label>
          {!unlimited ? (
            <>
              <Label htmlFor="pp-credits">Classes a month</Label>
              <Input
                id="pp-credits"
                name="credits"
                inputMode="numeric"
                defaultValue={draft.credits ?? 8}
                required
              />
            </>
          ) : null}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="pp-price">
          Price ({currency}){isPack ? "" : " a month"}
        </Label>
        <Input
          id="pp-price"
          name="price"
          inputMode="numeric"
          defaultValue={draft.price || ""}
          placeholder={isPack ? "40000" : "25000"}
          required
        />
      </div>
      <Button
        type="submit"
        className="w-full bg-[#6355ff] text-white hover:bg-[#5042e5]"
        disabled={pending}
      >
        {pending ? "Saving…" : draft.id ? "Save changes" : "Put on sale"}
      </Button>
    </form>
  );
}
