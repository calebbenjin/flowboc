"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Flower2, Layers, Loader2, Lock, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { money, type CurrencyCode } from "@/lib/demo";
import { formatClassDate, formatClassTime } from "@/lib/format-class-time";
import { buyPass, getMyPasses, requestPassCode, type MyPass } from "./actions";

type Product = {
  id: string;
  kind: "PACK" | "MEMBERSHIP";
  name: string;
  credits: number | null;
  price: number;
  validityDays: number;
};

function includesLine(p: Pick<Product, "kind" | "credits" | "validityDays">) {
  if (p.kind === "MEMBERSHIP") {
    return p.credits === null ? "Unlimited classes, every month" : `${p.credits} classes a month`;
  }
  return `${p.credits} classes · use within ${p.validityDays} days`;
}

const dateOnly = (iso: string, timezone?: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(timezone ? { timeZone: timezone } : {}),
  }).format(new Date(iso));

export function PassesClient({
  slug,
  instructorName,
  instructorPhoto,
  currency,
  accentColor,
  canPay,
  products,
  purchase,
  initialBuyId = null,
}: {
  slug: string;
  instructorName: string;
  instructorPhoto: string | null;
  currency: CurrencyCode;
  accentColor: string;
  canPay: boolean;
  products: Product[];
  purchase: { ok: true; name: string; email: string } | { ok: false; error: string } | null;
  initialBuyId?: string | null;
}) {
  const [buying, setBuying] = useState<Product | null>(
    () => products.find((p) => p.id === initialBuyId) ?? null,
  );
  const firstName = instructorName.split(" ")[0];

  return (
    <div
      className="min-h-screen bg-[#faf8f4] px-4 py-8 sm:py-12"
      style={{ "--accent": accentColor } as CSSProperties}
    >
      <div className="mx-auto max-w-2xl">
        <Link
          href={`/${slug}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to {firstName}’s page
        </Link>

        <header className="mt-6 flex items-center gap-3">
          {instructorPhoto ? (
            <Image
              src={instructorPhoto}
              alt=""
              width={44}
              height={44}
              sizes="44px"
              className="size-11 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-11 place-items-center rounded-full bg-(--accent)/10 text-(--accent)">
              <Flower2 className="size-5" strokeWidth={1.4} />
            </span>
          )}
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Packs & memberships</h1>
            <p className="text-sm text-muted-foreground">With {instructorName}</p>
          </div>
        </header>

        {purchase ? (
          purchase.ok ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="flex items-center gap-2 font-medium text-emerald-900">
                <Check className="size-4" /> Your {purchase.name} is ready
              </p>
              <p className="mt-1 text-sm text-emerald-900/80">
                We’ve emailed the details to {purchase.email}. To use it, book any class with this
                email and choose “Use my pass”.
              </p>
              <Button asChild className="mt-4 bg-(--accent) text-white hover:bg-(--accent)/90">
                <Link href={`/${slug}`}>Book a class</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              {purchase.error}
            </div>
          )
        ) : null}

        {products.length > 0 ? (
          <ul className="mt-8 grid gap-3">
            {products.map((p) => {
              const perClass =
                p.kind === "PACK" && p.credits ? Math.round(p.price / p.credits) : null;
              const Icon = p.kind === "PACK" ? Layers : Repeat;
              return (
                <li
                  key={p.id}
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--accent)/10 text-(--accent)">
                    <Icon className="size-5" strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {p.kind === "PACK" ? "Class pack" : "Membership"}
                    </p>
                    <h2 className="text-lg font-semibold">{p.name}</h2>
                    <p className="text-sm text-muted-foreground">{includesLine(p)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <p className="text-right">
                      <span className="block text-lg font-semibold">
                        {money(p.price, currency)}
                        {p.kind === "MEMBERSHIP" ? (
                          <span className="text-sm font-normal text-muted-foreground"> /month</span>
                        ) : null}
                      </span>
                      {perClass ? (
                        <span className="block text-xs text-muted-foreground">
                          {money(perClass, currency)} a class
                        </span>
                      ) : null}
                    </p>
                    <Button
                      disabled={!canPay}
                      onClick={() => setBuying(p)}
                      className="bg-(--accent) text-white hover:bg-(--accent)/90"
                    >
                      {canPay ? "Buy" : "Coming soon"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-8 rounded-2xl border border-border bg-white p-5 text-sm text-muted-foreground">
            {firstName} isn’t selling packs or memberships right now.
          </p>
        )}

        <MyPasses slug={slug} />

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Booking with <Link href="/">Flowboc</Link>
        </p>
      </div>

      <BuyDialog
        slug={slug}
        product={buying}
        currency={currency}
        accentColor={accentColor}
        onClose={() => setBuying(null)}
      />
    </div>
  );
}

function BuyDialog({
  slug,
  product,
  currency,
  accentColor,
  onClose,
}: {
  slug: string;
  product: Product | null;
  currency: CurrencyCode;
  accentColor: string;
  onClose: () => void;
}) {
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) return;
    const form = new FormData(e.currentTarget);
    setPending(true);
    try {
      const result = await buyPass({
        slug,
        productId: product.id,
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
        website: String(form.get("website") ?? ""),
      });
      if (result.ok) {
        window.location.href = result.authorizationUrl;
        return; // leaving the page, keep the spinner
      }
      toast.error(result.error);
    } catch {
      toast.error("Network error. Please check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <Dialog open={product !== null} onOpenChange={(open) => !open && onClose()}>
      {/* Portalled outside the page wrapper, so it needs the accent again. */}
      <DialogContent className="sm:max-w-md" style={{ "--accent": accentColor } as CSSProperties}>
        {product ? (
          <>
            <DialogHeader>
              <DialogTitle>{product.name}</DialogTitle>
              <DialogDescription>
                {includesLine(product)}. Use this email whenever you book.
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
              <div className="space-y-2">
                <Label htmlFor="pass-name">Full name</Label>
                <Input id="pass-name" name="name" autoComplete="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pass-email">Email</Label>
                <Input id="pass-email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pass-phone">Phone number</Label>
                <Input id="pass-phone" name="phone" type="tel" autoComplete="tel" />
              </div>
              <div className="sr-only" aria-hidden="true">
                <Label htmlFor="pass-website">Website</Label>
                <Input id="pass-website" name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <Button
                type="submit"
                className="w-full bg-(--accent) text-white hover:bg-(--accent)/90"
                disabled={pending}
              >
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Redirecting…
                  </>
                ) : (
                  `Pay ${money(product.price, currency)}`
                )}
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3" /> Secure checkout with Paystack
              </p>
            </form>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function MyPasses({ slug }: { slug: string }) {
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [passes, setPasses] = useState<MyPass[] | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "");
    setPending(true);
    try {
      if (!codeSent) {
        const result = await requestPassCode({ slug, email });
        if (result.ok) setCodeSent(true);
        else toast.error(result.error);
      } else {
        const result = await getMyPasses({ slug, email, code });
        if (result.ok) setPasses(result.passes);
        else toast.error(result.error);
      }
    } catch {
      toast.error("Network error. Please check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-10" aria-labelledby="my-passes">
      <h2 id="my-passes" className="text-lg font-semibold">
        Already have a pass?
      </h2>
      {passes ? (
        passes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">We couldn’t find a pass for {email}.</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {passes.map((p) => (
              <li key={p.id} className="rounded-2xl border border-border bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.active
                        ? `Until ${dateOnly(p.expiresAt)}`
                        : new Date(p.startsAt) > new Date()
                          ? `Starts ${dateOnly(p.startsAt)}`
                          : `Ended ${dateOnly(p.expiresAt)}`}
                    </p>
                  </div>
                  <p className="text-right text-sm font-medium">
                    {p.credits === null
                      ? "Unlimited"
                      : `${Math.max(0, p.credits - p.used)} of ${p.credits} left`}
                  </p>
                </div>
                {p.upcoming.length > 0 ? (
                  <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
                    {p.upcoming.map((b) => {
                      const timing = { startAt: new Date(b.startAt), timezone: b.timezone };
                      return (
                        <li key={b.id} className="flex justify-between gap-3">
                          <span className="truncate">{b.className}</span>
                          <span className="shrink-0 text-muted-foreground">
                            {formatClassDate(timing)} · {formatClassTime(timing)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mt-3 space-y-3 rounded-2xl border border-border bg-white p-5"
        >
          <p className="text-sm text-muted-foreground">
            See what’s left on your pass. We’ll email you a code, no password needed.
          </p>
          <div className="space-y-2">
            <Label htmlFor="mine-email">Email</Label>
            <Input
              id="mine-email"
              type="email"
              autoComplete="email"
              required
              readOnly={codeSent}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {codeSent ? (
            <div className="space-y-2">
              <Label htmlFor="mine-code">The 6-digit code from your email</Label>
              <Input
                id="mine-code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                If this email has a pass, the code is on its way.{" "}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => setCodeSent(false)}
                >
                  Change email
                </button>
              </p>
            </div>
          ) : null}
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {codeSent ? "Show my passes" : "Email me a code"}
          </Button>
        </form>
      )}
    </section>
  );
}
