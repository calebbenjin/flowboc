"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarX2,
  Check,
  Instagram,
  Layers,
  MapPin,
  Repeat,
  Video,
} from "lucide-react";
import { money } from "@/lib/demo";
import { formatClassDate, formatClassTime } from "@/lib/format-class-time";
import { cn } from "@/lib/utils";
import {
  socialHref,
  socialIcons,
  type PublicClass,
  type PublicInstructor,
} from "@/lib/public-page-layout";

// The two fitness templates. Both lead with class packs and memberships —
// the reason a regular comes back — then the schedule, then everything
// else the instructor added (links, 1:1 sessions, ebook) via `blocks`.
//   pulse: Starter. Light, bold, one column.
//   peak:  Pro. Dark, full-bleed cover, membership spotlight, day tabs.

type Pass = NonNullable<PublicInstructor["passes"]>[number];

const SCHEDULE_LIMIT = 12;

function dayKey(c: PublicClass) {
  return formatClassDate({ startAt: new Date(c.startAt), timezone: c.timezone });
}

function groupByDay(classes: PublicClass[]) {
  const days: { label: string; classes: PublicClass[] }[] = [];
  for (const c of classes) {
    const label = dayKey(c);
    const last = days.at(-1);
    if (last?.label === label) last.classes.push(c);
    else days.push({ label, classes: [c] });
  }
  return days;
}

// What one class usually costs, to show what a pack saves. The median of
// upcoming paid classes, so one pricey workshop doesn't inflate it.
function typicalClassPrice(classes: PublicClass[]): number | null {
  const prices = classes
    .map((c) => c.price)
    .filter((p) => p > 0)
    .sort((a, b) => a - b);
  if (prices.length === 0) return null;
  return prices[Math.floor(prices.length / 2)]!;
}

function passIncludes(p: Pass) {
  if (p.kind === "MEMBERSHIP") {
    return p.credits === null ? "Unlimited classes" : `${p.credits} classes a month`;
  }
  return `${p.credits} classes · ${p.validityDays} days to use them`;
}

function savingLabel(p: Pass, dropIn: number | null): string | null {
  if (!dropIn || p.kind !== "PACK" || !p.credits) return null;
  const saved = dropIn * p.credits - p.price;
  const percent = saved / (dropIn * p.credits);
  return percent >= 0.05 ? `Save ${Math.round(percent * 100)}%` : null;
}

export function FitnessPage({
  variant,
  instructor,
  classes,
  joinedWaitlist,
  onJoinWaitlist,
  blocks,
  newsletter,
  footer,
}: {
  variant: "pulse" | "peak";
  instructor: PublicInstructor;
  classes: PublicClass[];
  joinedWaitlist: Set<string>;
  onJoinWaitlist: (classId: string) => void;
  blocks: ReactNode;
  newsletter: ReactNode;
  footer: ReactNode;
}) {
  const dark = variant === "peak";
  const passes = instructor.passes ?? [];
  const memberships = passes.filter((p) => p.kind === "MEMBERSHIP");
  const packs = passes.filter((p) => p.kind === "PACK");
  const dropIn = typicalClassPrice(classes);
  const buyHref = (p: Pass) => `/${instructor.slug}/passes?buy=${p.id}`;
  const primary = memberships[0] ?? packs[0];

  return (
    <div
      className={cn(
        "fitness-page min-h-screen font-[family-name:var(--font-dm-sans)]",
        dark ? "bg-[#0d0d10] text-white" : "bg-[#f5f5f2] text-[#111114]",
      )}
    >
      {dark ? (
        <PeakHero instructor={instructor} primary={primary} />
      ) : (
        <PulseHero instructor={instructor} primary={primary} />
      )}

      <main className="mx-auto max-w-3xl px-4 pb-10 sm:px-6">
        {passes.length > 0 ? (
          <section id="memberships" className="scroll-mt-6 pt-10">
            <SectionHeading
              dark={dark}
              eyebrow="Train more, pay less"
              title="Packs & memberships"
            />
            <div className="mt-5 grid gap-3">
              {memberships.map((p, i) => (
                <MembershipCard
                  key={p.id}
                  pass={p}
                  dark={dark}
                  featured={i === 0}
                  currency={instructor.currency}
                  href={buyHref(p)}
                />
              ))}
              {packs.length > 0 ? (
                <div className={cn("grid gap-3", packs.length > 1 && "sm:grid-cols-2")}>
                  {packs.map((p) => (
                    <PackCard
                      key={p.id}
                      pass={p}
                      dark={dark}
                      saving={savingLabel(p, dropIn)}
                      currency={instructor.currency}
                      href={buyHref(p)}
                    />
                  ))}
                </div>
              ) : null}
            </div>
            <p className={cn("mt-3 text-xs", dark ? "text-white/50" : "text-black/50")}>
              Already have one? Book any class below with your email and choose “Use my pass”.{" "}
              <Link href={`/${instructor.slug}/passes`} className="underline underline-offset-2">
                Check your balance
              </Link>
            </p>
          </section>
        ) : null}

        <section id="schedule" className="scroll-mt-6 pt-10">
          <SectionHeading
            dark={dark}
            eyebrow={dropIn ? `Drop in from ${money(dropIn, instructor.currency)}` : "Book a spot"}
            title="Schedule"
          />
          {classes.length === 0 ? (
            <div
              className={cn(
                "mt-5 flex flex-col items-center rounded-2xl p-8 text-center",
                dark ? "bg-white/5" : "bg-white",
              )}
            >
              <CalendarX2 className="size-6 opacity-60" />
              <p className="mt-3 font-semibold">No classes on the schedule right now</p>
              <p className={cn("mt-1 text-sm", dark ? "text-white/60" : "text-black/60")}>
                Check back soon for the next session.
              </p>
            </div>
          ) : dark ? (
            <DayTabs
              classes={classes}
              instructor={instructor}
              joinedWaitlist={joinedWaitlist}
              onJoinWaitlist={onJoinWaitlist}
            />
          ) : (
            <div className="mt-5 space-y-6">
              {groupByDay(classes.slice(0, SCHEDULE_LIMIT)).map((day) => (
                <div key={day.label}>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-black/50">
                    {day.label}
                  </h3>
                  <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white">
                    {day.classes.map((c) => (
                      <ClassRow
                        key={c.id}
                        c={c}
                        dark={false}
                        instructor={instructor}
                        onWaitlist={joinedWaitlist.has(c.id)}
                        onJoinWaitlist={() => onJoinWaitlist(c.id)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {classes.length > SCHEDULE_LIMIT ? (
            <Link
              href={`/${instructor.slug}/classes`}
              className={cn(
                "mt-4 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold",
                dark ? "bg-white/5 hover:bg-white/10" : "bg-white hover:bg-black/[0.03]",
              )}
            >
              See the full schedule <ArrowRight className="size-4" />
            </Link>
          ) : null}
        </section>

        <div className={cn("pt-10", dark && "fitness-dark-blocks")}>{blocks}</div>
        {newsletter ? <div className="mt-6 flex justify-center">{newsletter}</div> : null}
      </main>
      {footer}
    </div>
  );
}

function SectionHeading({
  dark,
  eyebrow,
  title,
}: {
  dark: boolean;
  eyebrow: string;
  title: string;
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--theme)">{eyebrow}</p>
      <h2
        className={cn(
          "mt-1 text-3xl font-black uppercase tracking-tight sm:text-4xl",
          dark ? "text-white" : "text-[#111114]",
        )}
      >
        {title}
      </h2>
    </div>
  );
}

function Socials({ instructor, dark }: { instructor: PublicInstructor; dark: boolean }) {
  if (instructor.socials.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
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
              "grid size-9 place-items-center rounded-full transition-colors",
              dark ? "bg-white/10 hover:bg-white/20" : "bg-black/5 hover:bg-black/10",
            )}
          >
            <Icon className="size-4" />
          </a>
        );
      })}
    </div>
  );
}

function Avatar({ instructor, className }: { instructor: PublicInstructor; className: string }) {
  return instructor.photoUrl ? (
    <Image
      src={instructor.photoUrl}
      alt={instructor.name}
      width={240}
      height={240}
      priority
      sizes="160px"
      className={cn("object-cover", className)}
    />
  ) : (
    <div
      className={cn(
        "grid place-items-center bg-(--theme) text-3xl font-black text-(--theme-on)",
        className,
      )}
    >
      {instructor.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)}
    </div>
  );
}

function HeroActions({
  instructor,
  primary,
  dark,
}: {
  instructor: PublicInstructor;
  primary: Pass | undefined;
  dark: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {primary ? (
        <a
          href="#memberships"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-(--theme) px-5 text-sm font-bold uppercase tracking-wide text-(--theme-on)"
        >
          {primary.kind === "MEMBERSHIP" ? "Become a member" : "Get a class pack"}
          <ArrowRight className="size-4" />
        </a>
      ) : null}
      <a
        href="#schedule"
        className={cn(
          "inline-flex h-12 items-center rounded-xl px-5 text-sm font-bold uppercase tracking-wide",
          primary
            ? dark
              ? "bg-white/10 hover:bg-white/20"
              : "bg-black/5 hover:bg-black/10"
            : "bg-(--theme) text-(--theme-on)",
        )}
      >
        {primary ? "Schedule" : "Book a class"}
      </a>
      <span className="sr-only">{instructor.name}</span>
    </div>
  );
}

function PulseHero({
  instructor,
  primary,
}: {
  instructor: PublicInstructor;
  primary: Pass | undefined;
}) {
  return (
    <header className="mx-auto max-w-3xl px-4 pt-10 sm:px-6 sm:pt-14">
      <div className="flex flex-col gap-5 rounded-3xl bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar instructor={instructor} className="size-28 shrink-0 rounded-2xl sm:size-36" />
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            {instructor.location ? (
              <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-black/50">
                <MapPin className="size-3.5" /> {instructor.location}
              </p>
            ) : null}
            <h1 className="mt-1 text-3xl font-black uppercase leading-none tracking-tight sm:text-4xl">
              {instructor.name}
            </h1>
          </div>
          {instructor.specialties.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {instructor.specialties.map((s) => (
                <span
                  key={s}
                  className="rounded-md bg-(--theme)/10 px-2 py-1 text-xs font-semibold text-(--theme)"
                >
                  {s}
                </span>
              ))}
            </div>
          ) : null}
          {instructor.bio ? (
            <p className="text-sm leading-relaxed text-black/65">{instructor.bio}</p>
          ) : null}
          <Socials instructor={instructor} dark={false} />
        </div>
      </div>
      <div className="mt-4">
        <HeroActions instructor={instructor} primary={primary} dark={false} />
      </div>
    </header>
  );
}

function PeakHero({
  instructor,
  primary,
}: {
  instructor: PublicInstructor;
  primary: Pass | undefined;
}) {
  return (
    <header className="relative isolate overflow-hidden">
      {instructor.coverImageUrl ? (
        <Image
          src={instructor.coverImageUrl}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
      ) : (
        <div
          className="absolute inset-0 -z-20"
          style={{
            background:
              "radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, var(--theme) 55%, transparent), transparent 60%), #0d0d10",
          }}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-black/55 to-[#0d0d10]" />
      <div className="mx-auto max-w-3xl px-4 pb-6 pt-16 sm:px-6 sm:pt-24">
        <Avatar
          instructor={instructor}
          className="size-20 rounded-2xl ring-2 ring-white/20 sm:size-24"
        />
        {instructor.location ? (
          <p className="mt-6 flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
            <MapPin className="size-3.5" /> {instructor.location}
          </p>
        ) : null}
        <h1 className="mt-2 text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl">
          {instructor.name}
        </h1>
        {instructor.specialties.length > 0 ? (
          <p className="mt-4 text-sm font-semibold uppercase tracking-[0.14em] text-(--theme)">
            {instructor.specialties.join(" · ")}
          </p>
        ) : null}
        {instructor.bio ? (
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75">{instructor.bio}</p>
        ) : null}
        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <HeroActions instructor={instructor} primary={primary} dark />
          <Socials instructor={instructor} dark />
        </div>
      </div>
    </header>
  );
}

function MembershipCard({
  pass,
  dark,
  featured,
  currency,
  href,
}: {
  pass: Pass;
  dark: boolean;
  featured: boolean;
  currency: PublicInstructor["currency"];
  href: string;
}) {
  const spotlight = featured;
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex flex-col gap-4 overflow-hidden rounded-2xl p-5 transition-transform sm:flex-row sm:items-center sm:p-6",
        spotlight
          ? "bg-(--theme) text-(--theme-on)"
          : dark
            ? "bg-white/5 hover:bg-white/10"
            : "bg-white hover:bg-black/[0.02]",
      )}
    >
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em]",
            spotlight ? "opacity-80" : "text-(--theme)",
          )}
        >
          <Repeat className="size-3.5" /> Membership{spotlight ? " · Best value" : ""}
        </p>
        <h3 className="mt-1 text-2xl font-black uppercase tracking-tight">{pass.name}</h3>
        <ul className={cn("mt-2 space-y-1 text-sm", spotlight ? "opacity-90" : "opacity-70")}>
          <li className="flex items-center gap-1.5">
            <Check className="size-4" /> {passIncludes(pass)}
          </li>
          <li className="flex items-center gap-1.5">
            <Check className="size-4" /> Book any class with your email
          </li>
        </ul>
      </div>
      <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end">
        <p className="text-3xl font-black tracking-tight">
          {money(pass.price, currency)}
          <span className="text-sm font-semibold opacity-70">/mo</span>
        </p>
        <span
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold uppercase tracking-wide",
            spotlight ? "bg-(--theme-on) text-(--theme)" : "bg-(--theme) text-(--theme-on)",
          )}
        >
          Join <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function PackCard({
  pass,
  dark,
  saving,
  currency,
  href,
}: {
  pass: Pass;
  dark: boolean;
  saving: string | null;
  currency: PublicInstructor["currency"];
  href: string;
}) {
  const perClass = pass.credits ? Math.round(pass.price / pass.credits) : null;
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col rounded-2xl p-5 transition-colors",
        dark ? "bg-white/5 hover:bg-white/10" : "bg-white hover:bg-black/[0.02]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-(--theme)">
          <Layers className="size-3.5" /> Class pack
        </p>
        {saving ? (
          <span className="rounded-md bg-(--theme) px-2 py-0.5 text-[0.7rem] font-bold uppercase text-(--theme-on)">
            {saving}
          </span>
        ) : null}
      </div>
      <h3 className="mt-1 text-xl font-black uppercase tracking-tight">{pass.name}</h3>
      <p className={cn("text-sm", dark ? "text-white/60" : "text-black/60")}>
        {passIncludes(pass)}
      </p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p>
          <span className="block text-2xl font-black tracking-tight">
            {money(pass.price, currency)}
          </span>
          {perClass ? (
            <span className={cn("text-xs", dark ? "text-white/50" : "text-black/50")}>
              {money(perClass, currency)} a class
            </span>
          ) : null}
        </p>
        <span className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-(--theme) px-4 text-sm font-bold uppercase text-(--theme-on)">
          Buy <ArrowRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

function ClassRow({
  c,
  dark,
  instructor,
  onWaitlist,
  onJoinWaitlist,
}: {
  c: PublicClass;
  dark: boolean;
  instructor: PublicInstructor;
  onWaitlist: boolean;
  onJoinWaitlist: () => void;
}) {
  const timing = { startAt: new Date(c.startAt), timezone: c.timezone };
  const full = c.spots <= 0;
  const action =
    "inline-flex h-10 shrink-0 items-center rounded-xl px-4 text-xs font-bold uppercase tracking-wide";
  return (
    <li className="flex items-center gap-3 p-4 sm:gap-4">
      <div className="w-[4.5rem] shrink-0">
        <p className="text-sm font-black tabular-nums sm:text-base">{formatClassTime(timing)}</p>
        <p className={cn("text-xs", dark ? "text-white/50" : "text-black/50")}>
          {c.durationMinutes} min
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{c.name}</p>
        <p
          className={cn(
            "flex items-center gap-1 truncate text-xs",
            dark ? "text-white/55" : "text-black/55",
          )}
        >
          {c.mode === "ONLINE" ? (
            <Video className="size-3 shrink-0" />
          ) : (
            <MapPin className="size-3 shrink-0" />
          )}
          <span className="truncate">
            {c.mode === "ONLINE" ? "Online" : (c.location ?? "Location to be confirmed")}
          </span>
          {!full && c.spots <= 5 ? (
            <span className="shrink-0 font-semibold text-(--theme)">
              · {c.spots} {c.spots === 1 ? "spot" : "spots"} left
            </span>
          ) : null}
        </p>
      </div>
      <p className="hidden shrink-0 text-sm font-bold sm:block">
        {c.price === 0 ? "Free" : money(c.price, instructor.currency)}
      </p>
      {full ? (
        <button
          type="button"
          disabled={onWaitlist}
          onClick={onJoinWaitlist}
          className={cn(action, dark ? "bg-white/10" : "bg-black/5", onWaitlist && "opacity-60")}
        >
          {onWaitlist ? "On waitlist" : "Waitlist"}
        </button>
      ) : (
        <Link
          href={`/${instructor.slug}/book/${c.id}`}
          className={cn(action, "bg-(--theme) text-(--theme-on)")}
        >
          Book
        </Link>
      )}
    </li>
  );
}

function DayTabs({
  classes,
  instructor,
  joinedWaitlist,
  onJoinWaitlist,
}: {
  classes: PublicClass[];
  instructor: PublicInstructor;
  joinedWaitlist: Set<string>;
  onJoinWaitlist: (classId: string) => void;
}) {
  const days = groupByDay(classes).slice(0, 7);
  const [active, setActive] = useState(days[0]?.label);
  const day = days.find((d) => d.label === active) ?? days[0]!;

  return (
    <div className="mt-5">
      <div
        role="tablist"
        aria-label="Schedule by day"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
      >
        {days.map((d) => {
          const [weekday, ...rest] = d.label.split(" ");
          const selected = d.label === day.label;
          return (
            <button
              key={d.label}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActive(d.label)}
              className={cn(
                "flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-xl px-3 py-2 transition-colors",
                selected ? "bg-(--theme) text-(--theme-on)" : "bg-white/5 hover:bg-white/10",
              )}
            >
              <span className="text-[0.65rem] font-bold uppercase tracking-[0.14em] opacity-80">
                {weekday?.replace(",", "")}
              </span>
              <span className="text-sm font-black">{rest.join(" ")}</span>
            </button>
          );
        })}
      </div>
      <ul
        role="tabpanel"
        className="mt-3 divide-y divide-white/5 overflow-hidden rounded-2xl bg-white/5"
      >
        {day.classes.map((c) => (
          <ClassRow
            key={c.id}
            c={c}
            dark
            instructor={instructor}
            onWaitlist={joinedWaitlist.has(c.id)}
            onJoinWaitlist={() => onJoinWaitlist(c.id)}
          />
        ))}
      </ul>
    </div>
  );
}
