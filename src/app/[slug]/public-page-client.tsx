"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type Dispatch, type SetStateAction } from "react";
import {
  Instagram,
  Share2,
  Check,
  CalendarX2,
  Leaf,
  Loader2,
  Send,
  Video,
  ArrowRight,
  Layers,
  Link2,
  Facebook,
  Linkedin,
  MessageCircle,
  X as XLogo,
  Download,
} from "lucide-react";
import Link from "next/link";
import { SageCoverSheet, SageClassCard, SageOfferCard } from "@/components/public/SageTheme";
import { sageBackgroundStyle } from "@/lib/sage-background";
import { publicFont } from "@/lib/public-page-theme";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NewsletterOptIn } from "@/components/NewsletterOptIn";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { EmptyState } from "@/components/EmptyState";
// CSS-only entrance (tw-animate-css) so content is visible as soon as the
// stylesheet lands, instead of waiting for JS to hydrate a motion component.
// Sage template: how many class cards sit on the profile before the rest
// move behind the "Upcoming classes" link to /[slug]/classes.
export const SAGE_MAX_CLASSES = 2;

const revealClass =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500 motion-safe:fill-mode-both";
import { cn } from "@/lib/utils";
import { money, type CurrencyCode } from "@/lib/demo";
import { useIsBrightImage } from "@/lib/use-image-brightness";
import {
  isColorBright,
  backgroundColorValue,
  backgroundImageValue,
  hasActiveBackground,
  isFlatBackgroundBright,
} from "@/lib/public-page-background";
import { toast } from "sonner";
import { CookieSettingsButton } from "@/components/CookieBanner";
import { FitnessPage } from "@/components/public/FitnessPage";
import {
  socialIcons,
  socialHref,
  linkIconFor,
  groupPublicClasses,
  type PublicInstructor,
  type PublicClass,
} from "@/lib/public-page-layout";
import {
  bookVideoCall,
  buyEbook,
  joinWaitlist,
  subscribeToNewsletter,
  verifyEbookPurchase,
  verifyVideoCallPayment,
} from "./actions";

export type { PublicInstructor, PublicClass };

function trackLinkClick(linkId: string) {
  navigator.sendBeacon?.("/api/links/click", JSON.stringify({ linkId }));
}

// Modeled on Linktree's "Share Linktree" sheet: a branded preview card, a
// row of share-target shortcuts, then a CTA to get your own page.
function ShareDialog({
  open,
  onOpenChange,
  instructor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instructor: PublicInstructor;
}) {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (open) setUrl(window.location.href);
  }, [open]);

  const shareText = `${instructor.name} — Book a class`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const targets = [
    {
      label: "X",
      icon: XLogo,
      className: "bg-black text-white",
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`,
    },
    {
      label: "Facebook",
      icon: Facebook,
      className: "bg-[#1877F2] text-white",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      label: "WhatsApp",
      icon: MessageCircle,
      className: "bg-[#25D366] text-white",
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`,
    },
    {
      label: "LinkedIn",
      icon: Linkedin,
      className: "bg-[#0A66C2] text-white",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle>Share {instructor.name}&apos;s page</SheetTitle>
          <SheetDescription className="sr-only">
            Share this booking page or copy its link.
          </SheetDescription>
        </SheetHeader>

        <div
          className="flex flex-col items-center gap-3 rounded-2xl px-6 py-10 text-center"
          style={{ backgroundColor: instructor.themeColor }}
        >
          {instructor.photoUrl ? (
            <Image
              src={instructor.photoUrl}
              alt=""
              width={96}
              height={96}
              sizes="96px"
              className="size-24 rounded-full object-cover ring-2 ring-white/70"
            />
          ) : (
            <div className="grid size-24 place-items-center rounded-full bg-white/15 text-xl font-medium text-white ring-2 ring-white/70">
              {instructor.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </div>
          )}
          <p className="text-lg font-semibold text-white drop-shadow-sm">{instructor.name}</p>
          <div className="flex items-center gap-1.5 text-sm text-white/85">
            <Image src="/flowboc-favicon.png" alt="" width={14} height={14} className="size-3.5" />/
            {instructor.slug}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex flex-col items-center gap-2"
          >
            <span className="grid size-13 place-items-center rounded-full bg-muted text-foreground">
              {copied ? <Check className="size-5" /> : <Link2 className="size-5" />}
            </span>
            <span className="text-xs text-muted-foreground">{copied ? "Copied" : "Copy link"}</span>
          </button>
          {targets.map((t) => (
            <a
              key={t.label}
              href={t.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-2"
            >
              <span className={cn("grid size-13 place-items-center rounded-full", t.className)}>
                <t.icon className="size-5" />
              </span>
              <span className="text-xs text-muted-foreground">{t.label}</span>
            </a>
          ))}
        </div>

        <div className="mt-2 border-t border-border pt-5">
          <p className="font-medium">Join {instructor.name} on Flowboc</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Get your own free Flowboc booking page — built for independent instructors.
          </p>
          <div className="mt-4 flex gap-2">
            <Button asChild variant="clay" className="flex-1 rounded-full">
              <a href="/auth">Sign up free</a>
            </Button>
            <Button asChild variant="quiet" className="flex-1 rounded-full">
              <a href="/">Find out more</a>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Modeled on Linktree's "Join the only link in bio" sheet shown when their
// logo mark is tapped — Flowboc's own promo, not the instructor's branding.
function ClaimSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [slug, setSlug] = useState("");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl border-none bg-clay text-clay-foreground"
      >
        <SheetHeader className="text-left">
          <Image src="/flowboc-favicon.png" alt="" width={32} height={32} className="size-8" />
          <SheetTitle className="mt-2 text-3xl leading-tight text-clay-foreground">
            The simplest way to book your classes
          </SheetTitle>
          <SheetDescription className="text-clay-foreground/80">
            One link for your classes, bookings and payments — share it anywhere your students are.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 flex items-center gap-1 rounded-xl bg-white px-4 py-3 text-foreground">
          <span className="text-muted-foreground">flowboc.com/</span>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="yourname"
            className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground/60"
          />
        </div>

        <Button
          asChild
          className="mt-4 w-full rounded-full bg-neutral-900 py-6 text-white hover:bg-neutral-900/90"
        >
          <a href={slug ? `/auth?slug=${encodeURIComponent(slug)}` : "/auth"}>Claim your Flowboc</a>
        </Button>

        <div className="mt-4 flex flex-col gap-1">
          <a href="/" className="text-sm text-clay-foreground underline underline-offset-2">
            Learn more about Flowboc
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Fixed corner badges that float over the page, same placement as the
// "home" + "share" pair Linktree shows on every public profile.
function CornerBadges({ instructor }: { instructor: PublicInstructor }) {
  const [shareOpen, setShareOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);

  return (
    <div className="max-w-3xl mx-auto">
      <button
        type="button"
        onClick={() => setClaimOpen(true)}
        aria-label="Flowboc"
        className="fixed left-4 top-4 z-50 grid size-11 place-items-center rounded-full bg-white shadow-md transition-transform hover:scale-105"
      >
        <Image src="/flowboc-favicon.png" alt="" width={20} height={20} className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => setShareOpen(true)}
        aria-label="Share this page"
        className="fixed right-4 top-4 z-50 grid size-11 place-items-center rounded-full bg-white shadow-md transition-transform hover:scale-105"
      >
        <Share2 className="size-4 text-foreground" />
      </button>
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} instructor={instructor} />
      <ClaimSheet open={claimOpen} onOpenChange={setClaimOpen} />
    </div>
  );
}

function NewsletterSignupDialog({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, kept off-screen
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const result = await subscribeToNewsletter({ slug, name, email, website });
      if (result.ok) {
        toast.success("You're subscribed!");
        setOpen(false);
        setName("");
        setEmail("");
      } else {
        toast.error(result.error);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="quiet" size="sm" className="flex items-center gap-2 rounded-md">
          <Send className="size-4 shrink-0" />
          <span className="flex-1">Join my newsletter</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Stay in the loop</DialogTitle>
          <DialogDescription>Get updates on new classes and openings by email.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <div className="space-y-2">
            <Label htmlFor="nname">Name (optional)</Label>
            <Input id="nname" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nemail">Email</Label>
            <Input
              id="nemail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sarah@mail.com"
            />
          </div>
          <div className="sr-only" aria-hidden="true">
            <Label htmlFor="nwebsite">Website</Label>
            <Input
              id="nwebsite"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <Button type="submit" variant="clay" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Subscribing…
              </>
            ) : (
              "Subscribe"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Sage's newsletter block: an inline dark panel, so signing up is one field
// and one tap instead of opening a dialog.
function NewsletterCard({ slug }: { slug: string }) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, kept off-screen
  const [pending, setPending] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const result = await subscribeToNewsletter({ slug, email, website });
      if (result.ok) {
        setSubscribed(true);
        setEmail("");
      } else {
        toast.error(result.error);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="newsletter-card" aria-labelledby="newsletter-card-heading">
      <h2 id="newsletter-card-heading">Get the week&apos;s schedule</h2>
      <p>New classes and open spots, straight to your inbox.</p>
      {subscribed ? (
        <p role="status" className="newsletter-card-done">
          <Check className="size-4 shrink-0" aria-hidden="true" /> You&apos;re subscribed. See you
          in class.
        </p>
      ) : (
        <form className="newsletter-card-form" onSubmit={(e) => void handleSubmit(e)}>
          <label htmlFor="newsletter-card-email" className="sr-only">
            Email
          </label>
          <input
            id="newsletter-card-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="newsletter-card-website">Website</label>
            <input
              id="newsletter-card-website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <button type="submit" disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-label="Joining" /> : "Join"}
          </button>
        </form>
      )}
    </section>
  );
}

export function WaitlistDialog({
  slug,
  classId,
  classLabel,
  onOpenChange,
  onJoined,
}: {
  slug: string;
  classId: string | null;
  classLabel?: string | undefined;
  onOpenChange: (open: boolean) => void;
  onJoined: (classId: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!classId) return;

    setPending(true);
    try {
      const result = await joinWaitlist({ slug, classId, name, email });
      if (result.ok) {
        toast.success("You're on the waitlist");
        onJoined(classId);
        setName("");
        setEmail("");
      } else {
        toast.error(result.error);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={classId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Join the waitlist</DialogTitle>
          <DialogDescription>
            We&apos;ll email you if a spot opens up{classLabel ? ` for ${classLabel}` : ""}.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <div className="space-y-2">
            <Label htmlFor="wname">Full name</Label>
            <Input
              id="wname"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sarah Johnson"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wemail">Email</Label>
            <Input
              id="wemail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sarah@mail.com"
            />
          </div>
          <Button type="submit" variant="clay" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Joining…
              </>
            ) : (
              "Join waitlist"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type VideoCallVerifyState =
  | { status: "idle" }
  | { status: "confirming" }
  | { status: "done"; meetingLink: string }
  | { status: "error"; message: string };

function BookCallDialog({
  open,
  onOpenChange,
  slug,
  offerTitle,
  price,
  currency,
  verifyState,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  offerTitle: string;
  price: number;
  currency: CurrencyCode;
  verifyState: VideoCallVerifyState;
}) {
  const isPaid = price > 0;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, kept off-screen
  const [pending, setPending] = useState(false);
  // From a fresh (same-session, free) booking — separate from verifyState's
  // "done" meetingLink, which comes from the parent confirming a payment
  // the student returned from Paystack for.
  const [bookedMeetingLink, setBookedMeetingLink] = useState<string | null>(null);

  const confirming = verifyState.status === "confirming";
  const meetingLink = verifyState.status === "done" ? verifyState.meetingLink : bookedMeetingLink;
  const confirmError = verifyState.status === "error" ? verifyState.message : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const result = await bookVideoCall({
        slug,
        name,
        email,
        website,
        newsletterOptIn: new FormData(e.currentTarget).get("newsletterOptIn") === "on",
      });
      if (result.ok) {
        if ("authorizationUrl" in result) {
          window.location.href = result.authorizationUrl;
          return; // leaving the page — keep the pending spinner showing
        }
        if ("meetingLink" in result) {
          setBookedMeetingLink(result.meetingLink);
          toast.success("You're booked!");
        }
      } else {
        toast.error(result.error);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setName("");
          setEmail("");
          setBookedMeetingLink(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        {confirming ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Confirming your payment…</p>
          </div>
        ) : meetingLink ? (
          <>
            <DialogHeader>
              <DialogTitle>You&apos;re booked</DialogTitle>
              <DialogDescription>
                We&apos;ve emailed you the details for &quot;{offerTitle}&quot;.
              </DialogDescription>
            </DialogHeader>
            <Button asChild variant="clay" className="w-full">
              <a href={meetingLink} target="_blank" rel="noopener noreferrer">
                Pick a time
              </a>
            </Button>
          </>
        ) : confirmError ? (
          <>
            <DialogHeader>
              <DialogTitle>Payment not confirmed</DialogTitle>
              <DialogDescription>{confirmError}</DialogDescription>
            </DialogHeader>
            <Button variant="quiet" className="w-full" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Find a time</DialogTitle>
              <DialogDescription>
                {isPaid
                  ? `We'll email you a link to pick a time for "${offerTitle}" as soon as your payment of ${money(price, currency)} goes through.`
                  : `We'll email you a link to pick a time for "${offerTitle}" right away.`}
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
              <div className="space-y-2">
                <Label htmlFor="vcname">Full name</Label>
                <Input
                  id="vcname"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sarah Johnson"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vcemail">Email</Label>
                <Input
                  id="vcemail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sarah@mail.com"
                />
              </div>
              <div className="sr-only" aria-hidden="true">
                <Label htmlFor="vcwebsite">Website</Label>
                <Input
                  id="vcwebsite"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <NewsletterOptIn />
              <Button type="submit" variant="clay" className="w-full" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {isPaid ? "Redirecting…" : "Booking…"}
                  </>
                ) : isPaid ? (
                  `Continue to payment — ${money(price, currency)}`
                ) : (
                  "Confirm"
                )}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function VideoCallCard({ instructor }: { instructor: PublicInstructor }) {
  const [open, setOpen] = useState(false);
  const [verifyState, setVerifyState] = useState<VideoCallVerifyState>({ status: "idle" });

  // Paystack appends ?reference= to the callback URL on a completed
  // checkout — auto-reopen the dialog and verify the payment, rather than
  // leaving the student back on the page with no feedback. Owned entirely
  // here (read URL + call verifyVideoCallPayment + hold the result) so
  // there's a single effect doing it, not split across this component and
  // the dialog — that split previously raced: the dialog's own mount-effect
  // ran before this effect had set the reference, so the verify call never
  // actually fired.
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference");
    if (!reference) return;
    setOpen(true);
    setVerifyState({ status: "confirming" });
    void verifyVideoCallPayment(reference).then((result) => {
      setVerifyState(
        result.ok
          ? { status: "done", meetingLink: result.meetingLink }
          : { status: "error", message: result.error },
      );
    });
    // Only ever check once, on mount.
  }, []);

  if (!instructor.videoCallEnabled || !instructor.consultationLink) return null;

  const title = instructor.videoCallTitle || "Book a Video Call with Me";
  const price = instructor.videoCallPrice ?? 0;
  const isPaid = price > 0;
  const canBook = !isPaid || instructor.payoutConnected;

  return (
    // Standard pages use the Sage offer card too; Sage spaces blocks with a gap.
    <div className={cn(revealClass, instructor.pageTemplate !== "SAGE" && "mb-4")}>
      <SageOfferCard
        kind="call"
        title={title}
        description={instructor.videoCallDescription}
        imageUrl={instructor.videoCallImageUrl}
        price={price}
        currency={instructor.currency}
        available={canBook}
        onClick={() => {
          setVerifyState({ status: "idle" });
          setOpen(true);
        }}
      />
      <BookCallDialog
        open={open}
        onOpenChange={setOpen}
        slug={instructor.slug}
        offerTitle={title}
        price={price}
        currency={instructor.currency}
        verifyState={verifyState}
      />
    </div>
  );
}

type EbookVerifyState =
  | { status: "idle" }
  | { status: "confirming" }
  | { status: "done"; downloadUrl: string }
  | { status: "error"; message: string };

function BuyEbookDialog({
  open,
  onOpenChange,
  slug,
  offerTitle,
  price,
  currency,
  verifyState,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  offerTitle: string;
  price: number;
  currency: CurrencyCode;
  verifyState: EbookVerifyState;
}) {
  const isPaid = price > 0;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, kept off-screen
  const [pending, setPending] = useState(false);
  // From a fresh (same-session, free) purchase — separate from verifyState's
  // "done" downloadUrl, which comes from the parent confirming a payment
  // the buyer returned from Paystack for.
  const [unlockedDownloadUrl, setUnlockedDownloadUrl] = useState<string | null>(null);

  const confirming = verifyState.status === "confirming";
  const downloadUrl = verifyState.status === "done" ? verifyState.downloadUrl : unlockedDownloadUrl;
  const confirmError = verifyState.status === "error" ? verifyState.message : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const result = await buyEbook({
        slug,
        name,
        email,
        website,
        newsletterOptIn: new FormData(e.currentTarget).get("newsletterOptIn") === "on",
      });
      if (result.ok) {
        if ("authorizationUrl" in result) {
          window.location.href = result.authorizationUrl;
          return; // leaving the page — keep the pending spinner showing
        }
        if ("downloadUrl" in result) {
          setUnlockedDownloadUrl(result.downloadUrl);
          toast.success("It's yours!");
        }
      } else {
        toast.error(result.error);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setName("");
          setEmail("");
          setUnlockedDownloadUrl(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        {confirming ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Confirming your payment…</p>
          </div>
        ) : downloadUrl ? (
          <>
            <DialogHeader>
              <DialogTitle>It&apos;s yours</DialogTitle>
              <DialogDescription>
                We&apos;ve emailed you the download link for &quot;{offerTitle}&quot;.
              </DialogDescription>
            </DialogHeader>
            <Button asChild variant="clay" className="w-full">
              <a href={downloadUrl}>Download now</a>
            </Button>
          </>
        ) : confirmError ? (
          <>
            <DialogHeader>
              <DialogTitle>Payment not confirmed</DialogTitle>
              <DialogDescription>{confirmError}</DialogDescription>
            </DialogHeader>
            <Button variant="quiet" className="w-full" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Get &quot;{offerTitle}&quot;</DialogTitle>
              <DialogDescription>
                {isPaid
                  ? `We'll email you the download link as soon as your payment of ${money(price, currency)} goes through.`
                  : `We'll email you the download link right away.`}
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
              <div className="space-y-2">
                <Label htmlFor="ebname">Full name</Label>
                <Input
                  id="ebname"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sarah Johnson"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ebemail">Email</Label>
                <Input
                  id="ebemail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sarah@mail.com"
                />
              </div>
              <div className="sr-only" aria-hidden="true">
                <Label htmlFor="ebwebsite">Website</Label>
                <Input
                  id="ebwebsite"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <NewsletterOptIn />
              <Button type="submit" variant="clay" className="w-full" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {isPaid ? "Redirecting…" : "Unlocking…"}
                  </>
                ) : isPaid ? (
                  `Continue to payment — ${money(price, currency)}`
                ) : (
                  "Get it free"
                )}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function EbookCard({ instructor }: { instructor: PublicInstructor }) {
  const [open, setOpen] = useState(false);
  const [verifyState, setVerifyState] = useState<EbookVerifyState>({ status: "idle" });

  // Mirrors VideoCallCard's handling of Paystack's ?reference= return —
  // owned entirely here so there's a single effect doing it.
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference");
    if (!reference) return;
    setOpen(true);
    setVerifyState({ status: "confirming" });
    void verifyEbookPurchase(reference).then((result) => {
      setVerifyState(
        result.ok
          ? { status: "done", downloadUrl: result.downloadUrl }
          : { status: "error", message: result.error },
      );
    });
    // Only ever check once, on mount.
  }, []);

  if (!instructor.ebookEnabled) return null;

  const title = instructor.ebookTitle || "My Ebook";
  const price = instructor.ebookPrice ?? 0;
  const isPaid = price > 0;
  const canBuy = !isPaid || instructor.payoutConnected;

  return (
    // Standard pages use the Sage offer card too; Sage spaces blocks with a gap.
    <div className={cn(revealClass, instructor.pageTemplate !== "SAGE" && "mb-4")}>
      <SageOfferCard
        kind="ebook"
        title={title}
        description={instructor.ebookDescription}
        imageUrl={instructor.ebookCoverUrl}
        price={price}
        currency={instructor.currency}
        available={canBuy}
        onClick={() => {
          setVerifyState({ status: "idle" });
          setOpen(true);
        }}
      />
      <BuyEbookDialog
        open={open}
        onOpenChange={setOpen}
        slug={instructor.slug}
        offerTitle={title}
        price={price}
        currency={instructor.currency}
        verifyState={verifyState}
      />
    </div>
  );
}

// One row linking to /[slug]/passes, where students compare and buy — the
// public page stays a list of links rather than growing a checkout.
function PassesCard({ instructor, sage }: { instructor: PublicInstructor; sage: boolean }) {
  const passes = instructor.passes ?? [];
  if (passes.length === 0 || !instructor.payoutConnected) return null;
  const hasPacks = passes.some((p) => p.kind === "PACK");
  const hasMemberships = passes.some((p) => p.kind === "MEMBERSHIP");
  const title =
    hasPacks && hasMemberships
      ? "Class packs & memberships"
      : hasPacks
        ? "Class packs"
        : "Memberships";
  const cheapest = passes[0]!;

  return (
    <Link
      href={`/${instructor.slug}/passes`}
      className={cn(revealClass, "sage-link-row flex items-center gap-3 p-3", !sage && "mb-4")}
    >
      <span className="sage-link-icon grid size-10 shrink-0 place-items-center rounded-md bg-(--theme)/12 text-(--theme)">
        <Layers className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-medium">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {passes.length === 1 ? cheapest.name : `${passes.length} options`} · from{" "}
          {money(cheapest.price, instructor.currency)}
        </span>
      </span>
      <ArrowRight className="size-4 shrink-0" />
    </Link>
  );
}

// Extracted so the "classes" content can be slotted into the reorderable
// block loop in PublicPageClient alongside the video-call/ebook cards and
// custom links — props are all already computed once in PublicPageClient
// and just passed through, not recomputed here.
function ClassesSection({
  classes,
  groups,
  instructor,
  joinedWaitlist,
  setWaitlistOpenFor,
}: {
  classes: PublicClass[];
  groups: ReturnType<typeof groupPublicClasses>;
  instructor: PublicInstructor;
  joinedWaitlist: Set<string>;
  setWaitlistOpenFor: Dispatch<SetStateAction<string | null>>;
}) {
  // A series shows one card for its next date that still has room (or its
  // first date when every one is full); the other dates are picked on the
  // booking page.
  const cards = groups.map((group) => {
    if (group.type === "single") return { key: group.cls.id, cls: group.cls, moreDates: 0 };
    const cls = group.occurrences.find((o) => o.spots > 0) ?? group.occurrences[0]!;
    return { key: group.seriesId, cls, moreDates: group.occurrences.length - 1 };
  });

  if (instructor.pageTemplate === "SAGE" && cards.length > 0) {
    // The Sage page keeps the profile tight: at most SAGE_MAX_CLASSES cards
    // here, and the "Upcoming classes" row (rendered by the page) takes over
    // once there are more than that.
    return (
      <>
        {cards.slice(0, SAGE_MAX_CLASSES).map(({ key, cls, moreDates }) => (
          <SageClassCard
            key={key}
            c={cls}
            slug={instructor.slug}
            currency={instructor.currency}
            onWaitlist={joinedWaitlist.has(cls.id)}
            onJoinWaitlist={() => setWaitlistOpenFor(cls.id)}
            moreDates={moreDates}
          />
        ))}
      </>
    );
  }
  if (classes.length === 0) {
    return (
      <EmptyState
        className="my-3"
        icon={CalendarX2}
        title="No upcoming classes right now"
        body="Check back soon, or follow along on social for the next drop."
      />
    );
  }

  // Standard pages use the Sage card too, but list every class.
  return (
    <div className="my-4 flex flex-col gap-4 sm:my-10">
      {cards.map(({ key, cls, moreDates }, i) => (
        <div
          key={key}
          className={revealClass}
          style={{ animationDelay: `${Math.min(i, 6) * 0.08}s` }}
        >
          <SageClassCard
            c={cls}
            slug={instructor.slug}
            currency={instructor.currency}
            onWaitlist={joinedWaitlist.has(cls.id)}
            onJoinWaitlist={() => setWaitlistOpenFor(cls.id)}
            moreDates={moreDates}
          />
        </div>
      ))}
    </div>
  );
}

export function PublicPageClient({
  instructor,
  classes,
  blockOrder,
}: {
  instructor: PublicInstructor;
  classes: PublicClass[];
  blockOrder: string[];
}) {
  const [waitlistOpenFor, setWaitlistOpenFor] = useState<string | null>(null);
  const [joinedWaitlist, setJoinedWaitlist] = useState<Set<string>>(new Set());

  const isSage = instructor.pageTemplate === "SAGE";
  const font = publicFont(instructor.pageFont);
  const groups = groupPublicClasses(classes);
  const isImageBg = instructor.backgroundType === "IMAGE";
  const hasBg = hasActiveBackground(instructor);
  // A photo background can be any brightness, so the header (sitting
  // directly over it, outside the cards' own bg-card surfaces) switches to
  // white text + a shadow for guaranteed contrast, same treatment as
  // captions over a photo anywhere else — unless the photo itself is light,
  // in which case white text disappears, so it falls back to dark text. A
  // flat color/gradient background has no pixels to sample, so its
  // brightness is read straight from the stored hex value(s) instead.
  const imageIsBright = useIsBrightImage(isImageBg ? instructor.backgroundImageUrl : null);
  const bgIsBright = isImageBg ? imageIsBright : isFlatBackgroundBright(instructor);
  // Over a background image, pick white or black outright based on measured
  // brightness (no soft "muted" shades) and bump the weight to font-medium —
  // the extra contrast and heft are what keep the header legible over an
  // arbitrary photo.
  const heroTextClass = hasBg
    ? bgIsBright
      ? "text-black font-medium"
      : "text-white font-medium drop-shadow-sm"
    : undefined;
  const heroSecondaryTextClass = hasBg
    ? bgIsBright
      ? "text-black/80 font-medium"
      : "text-white/85 font-medium drop-shadow-sm"
    : "text-muted-foreground";

  function renderBlock(token: string) {
    if (token === "VIDEO_CALL") {
      return <VideoCallCard key={token} instructor={instructor} />;
    }
    if (token === "EBOOK") {
      return <EbookCard key={token} instructor={instructor} />;
    }
    if (token === "PASSES") {
      return <PassesCard key={token} instructor={instructor} sage={isSage} />;
    }
    if (token === "CLASSES") {
      return (
        <ClassesSection
          key={token}
          classes={classes}
          groups={groups}
          instructor={instructor}
          joinedWaitlist={joinedWaitlist}
          setWaitlistOpenFor={setWaitlistOpenFor}
        />
      );
    }
    const link = instructor.links.find((l) => l.id === token.slice("LINK:".length));
    if (!link) return null;
    const LinkIcon = linkIconFor(link.url);
    return (
      <a
        key={token}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackLinkClick(link.id)}
        className={cn("sage-link-row flex items-center gap-3 p-3", !isSage && "mb-4")}
      >
        {link.imageUrl ? (
          <Image
            src={link.imageUrl}
            alt=""
            width={40}
            height={40}
            sizes="40px"
            className="sage-link-icon size-10 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <span className="sage-link-icon grid size-10 shrink-0 place-items-center rounded-md bg-(--theme)/12 text-(--theme)">
            <LinkIcon className="size-[18px]" aria-hidden="true" />
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-left">{link.label}</span>
        <ArrowRight className="size-4 shrink-0" />
      </a>
    );
  }

  const waitlistDialog = (
    <WaitlistDialog
      slug={instructor.slug}
      classId={waitlistOpenFor}
      classLabel={classes.find((c) => c.id === waitlistOpenFor)?.name}
      onOpenChange={(open) => !open && setWaitlistOpenFor(null)}
      onJoined={(id) => {
        setJoinedWaitlist((prev) => new Set(prev).add(id));
        setWaitlistOpenFor(null);
      }}
    />
  );

  // Fitness templates (Pulse on Starter, Peak on Pro) have their own
  // layout: packs and memberships first, then the schedule, then the rest
  // of the instructor's blocks in their chosen order.
  if (instructor.pageTemplate === "PULSE" || instructor.pageTemplate === "PEAK") {
    const dark = instructor.pageTemplate === "PEAK";
    return (
      <div
        style={
          {
            "--theme": instructor.themeColor,
            "--theme-on": isColorBright(instructor.themeColor) ? "#111114" : "#ffffff",
            "--public-heading": "var(--font-dm-sans), sans-serif",
            "--public-body": "var(--font-dm-sans), sans-serif",
          } as CSSProperties
        }
      >
        <FitnessPage
          variant={dark ? "peak" : "pulse"}
          instructor={instructor}
          classes={classes}
          joinedWaitlist={joinedWaitlist}
          onJoinWaitlist={setWaitlistOpenFor}
          blocks={blockOrder.filter((t) => t !== "CLASSES" && t !== "PASSES").map(renderBlock)}
          newsletter={
            instructor.newsletterEnabled !== false ? (
              <NewsletterSignupDialog slug={instructor.slug} />
            ) : null
          }
          footer={
            <footer
              className={cn(
                "flex flex-col items-center gap-2 pb-8 text-xs",
                dark ? "text-white/50" : "text-black/50",
              )}
            >
              <nav className="flex flex-wrap justify-center gap-x-3 gap-y-1" aria-label="Legal">
                <a href="/privacy" className="hover:underline">
                  Privacy
                </a>
                <a href="/terms" className="hover:underline">
                  Terms
                </a>
                <a href="/contact" className="hover:underline">
                  Report
                </a>
                <CookieSettingsButton className="hover:underline" />
              </nav>
              <p>
                Booking powered by{" "}
                <Link href="/" className="font-semibold">
                  Flowboc
                </Link>
              </p>
            </footer>
          }
        />
        {waitlistDialog}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "public-personalized",
        isSage ? "sage-page" : "min-h-screen bg-white bg-cover bg-center bg-fixed",
      )}
      style={
        {
          "--theme": instructor.themeColor,
          "--theme-on": isColorBright(instructor.themeColor) ? "#152018" : "#ffffff",
          "--public-heading": font.heading,
          "--public-body": font.body,
          ...(isSage ? sageBackgroundStyle(instructor) : {}),
          ...(!isSage && backgroundColorValue(instructor)
            ? { backgroundColor: backgroundColorValue(instructor)! }
            : {}),
          ...(!isSage && backgroundImageValue(instructor)
            ? { backgroundImage: backgroundImageValue(instructor)! }
            : {}),
        } as CSSProperties
      }
    >
      <CornerBadges instructor={instructor} />
      <div
        className={
          !isSage && hasBg && isImageBg ? "min-h-screen bg-black/20 backdrop-blur-[4px]" : undefined
        }
      >
        <div
          className={
            isSage ? "mx-auto max-w-3xl px-4 sm:px-6" : "mx-auto max-w-3xl px-4 pt-14 pb-6 lg:px-0"
          }
        >
          {isSage ? (
            <SageCoverSheet instructor={instructor} style={sageBackgroundStyle(instructor)}>
              <div className="sage-blocks">
                {blockOrder.map(renderBlock)}
                {groups.length > SAGE_MAX_CLASSES && (
                  <Link href={`/${instructor.slug}/classes`} className="sage-link-row">
                    <Leaf className="size-[18px] shrink-0" aria-hidden="true" />
                    <span className="flex-1">Upcoming classes</span>
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                )}
                {instructor.newsletterEnabled !== false && (
                  <NewsletterCard slug={instructor.slug} />
                )}
              </div>
              {waitlistDialog}
              <footer className="sage-footer">
                <p>
                  Powered by{" "}
                  <Link href="/" className="display">
                    Flowboc
                  </Link>
                </p>
                <nav className="mt-3 flex justify-center gap-4 text-[10px]" aria-label="Legal">
                  <Link href="/privacy">Privacy</Link>
                  <Link href="/terms">Terms</Link>
                  <Link href="/contact">Report</Link>
                  <CookieSettingsButton />
                </nav>
              </footer>
            </SageCoverSheet>
          ) : (
            <>
              <div className={revealClass}>
                <header className="mb-6 px-2 sm:mb-8">
                  <div className="flex items-center gap-4 sm:gap-5">
                    {instructor.photoUrl ? (
                      <Image
                        src={instructor.photoUrl}
                        alt={instructor.name}
                        width={112}
                        height={112}
                        priority
                        sizes="(min-width: 640px) 112px, 88px"
                        className={cn(
                          "size-22 shrink-0 rounded-full object-cover shadow-xl sm:size-28",
                          hasBg && "ring-4 ring-white/80",
                        )}
                      />
                    ) : (
                      <div
                        className={cn(
                          "grid size-22 shrink-0 place-items-center rounded-full bg-clay/12 text-2xl font-medium text-clay sm:size-28",
                          hasBg && "ring-4 ring-white/80",
                        )}
                      >
                        {instructor.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1 className={cn("text-2xl sm:text-3xl", heroTextClass)}>
                        {instructor.name}
                      </h1>
                      {instructor.specialties.length > 0 && (
                        <p
                          className={cn(
                            "mt-1.5 text-[11px] uppercase tracking-[0.16em]",
                            heroSecondaryTextClass,
                          )}
                        >
                          {instructor.specialties.join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                  {instructor.bio && (
                    <p
                      className={cn(
                        "mt-4 max-w-xl text-sm leading-relaxed sm:text-base",
                        heroSecondaryTextClass,
                      )}
                    >
                      {instructor.bio}
                    </p>
                  )}
                  {instructor.socials.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {instructor.socials.map((s) => {
                        const Icon = socialIcons[s.platform] ?? Instagram;
                        return (
                          <a
                            key={s.platform}
                            href={socialHref(s.platform, s.handle)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={s.platform}
                            className={cn(
                              "grid size-9 place-items-center rounded-full bg-white text-muted-foreground transition-colors hover:text-clay",
                              hasBg ? "shadow-sm" : "border border-border",
                            )}
                          >
                            <Icon className="size-4" />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </header>
              </div>
              <div className="my-2">{blockOrder.map(renderBlock)}</div>
              {waitlistDialog}
              <div className="mt-12 flex flex-col items-center gap-5 pb-4">
                <Button
                  asChild
                  variant="clay"
                  className="rounded-full bg-white text-black px-8 py-5 font-semibold shadow-sm"
                >
                  <a href="/auth">Get your own Flowboc</a>
                </Button>
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs",
                    heroSecondaryTextClass,
                  )}
                >
                  <a href="/privacy" className="hover:underline">
                    Privacy
                  </a>
                  <span>·</span>
                  <a href="/terms" className="hover:underline">
                    Terms
                  </a>
                  <span>·</span>
                  <a href="/contact" className="hover:underline">
                    Report
                  </a>
                  <span>·</span>
                  <CookieSettingsButton className="hover:underline" />
                </div>
                <p className="text-center text-xs text-muted-foreground">
                  Booking powered by <span className="display text-foreground">Flowboc</span>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
