"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { upload } from "@vercel/blob/client";
import posthog from "posthog-js";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  ImagePlus,
  Leaf,
  Loader2,
  Pencil,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PublicPagePreview } from "@/components/PublicPagePreview";
import { SagePreview } from "@/components/public/SagePreview";
import { compressImage } from "@/lib/compress-image";
import { browserTimezone, currencyForTimezone } from "@/lib/currency-from-timezone";
import { DISCIPLINES, DISCIPLINE_ORDER, specialtiesFor } from "@/lib/disciplines";
import { slugify } from "@/lib/slug";
import { siteHost } from "@/lib/site";
import { checkSlugAvailable, completeOnboarding, saveProfile, skipOnboarding } from "./actions";
import type { CurrencyCode, Discipline } from "@/generated/prisma/enums";
import styles from "./onboarding.module.css";

// Two short steps, then a finish screen. Everything else (location, phone,
// currency, page design, payouts) is set later from the dashboard.
const steps = ["page", "story", "done"] as const;
type Step = (typeof steps)[number];
type Defaults = {
  name: string;
  location: string;
  bio: string;
  phone: string;
  instagram: string;
  disciplines: Discipline[];
  specialties: string[];
  slug: string;
  currency: CurrencyCode;
  photoUrl: string | null;
  themeColor: string;
};
const copy: Record<Step, { eyebrow: string; title: string; body: string }> = {
  page: {
    eyebrow: "Step 1 of 2",
    title: "Set up your page",
    body: "Your name, what you teach, and the link students will use.",
  },
  story: {
    eyebrow: "Step 2 of 2",
    title: "Add a photo and bio",
    body: "Optional, but pages with a face and a few words get more bookings.",
  },
  done: {
    eyebrow: "All set",
    title: "Your page is live",
    body: "Add your first class so students have something to book.",
  },
};

function track(event: string, properties?: Record<string, unknown>) {
  if (process.env["NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"] && process.env["NEXT_PUBLIC_POSTHOG_HOST"])
    posthog.capture(event, properties);
}

export function OnboardingClient({
  defaults,
  canCustomize,
  isNew,
}: {
  defaults: Defaults;
  canCustomize: boolean;
  /** No instructor row yet: currency and timezone come from the browser. */
  isNew: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("page");
  const [profile, setProfile] = useState(defaults);
  const [timezone, setTimezone] = useState<string | undefined>(undefined);
  const [showStyles, setShowStyles] = useState(defaults.specialties.length > 0);
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{
    checking: boolean;
    message: string | null;
    ok: boolean;
  }>({ checking: false, message: null, ok: true });
  const [pending, setPending] = useState(false);
  const [photoPending, setPhotoPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const checkedSlug = useRef(0);
  // The link follows the name until the instructor edits it themselves.
  const slugTouched = useRef(!isNew);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const zone = browserTimezone();
    setTimezone(zone);
    if (isNew) setProfile((current) => ({ ...current, currency: currencyForTimezone(zone) }));
  }, [isNew]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  // Check the link shortly after it stops changing, so a taken link shows up
  // before the instructor presses Continue.
  useEffect(() => {
    const request = ++checkedSlug.current;
    if (!profile.slug) return;
    setSlugStatus((s) => ({ ...s, checking: true }));
    const timer = window.setTimeout(() => {
      checkSlugAvailable(profile.slug)
        .then((result) => {
          if (request !== checkedSlug.current) return;
          setSlugStatus({
            checking: false,
            ok: result.available,
            message: result.available ? null : (result.reason ?? "Choose another link."),
          });
          if (!result.available) setEditingSlug(true);
        })
        .catch(() => {
          if (request === checkedSlug.current)
            setSlugStatus({ checking: false, ok: true, message: null });
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [profile.slug]);

  function update<K extends keyof Defaults>(key: K, value: Defaults[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }
  function updateName(name: string) {
    setProfile((current) => ({
      ...current,
      name,
      ...(!slugTouched.current && name.trim() ? { slug: slugify(name) } : {}),
    }));
  }
  function move(next: Step) {
    setError(null);
    setStep(next);
  }

  function profileInput() {
    return {
      ...profile,
      instagramHandle: profile.instagram,
      ...(isNew && timezone ? { timezone } : {}),
    };
  }

  async function savePage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await saveProfile(profileInput());
      if (!result.ok) {
        setError(result.error);
        if (/link/i.test(result.error)) setEditingSlug(true);
        return;
      }
      track("onboarding_step_completed", { step: "page" });
      move("story");
    } catch {
      setError("We couldn’t save your page. Your details are still here — please try again.");
    } finally {
      setPending(false);
    }
  }

  async function finish(saveStory: boolean) {
    setPending(true);
    setError(null);
    try {
      if (saveStory) {
        const saved = await saveProfile(profileInput());
        if (!saved.ok) {
          setError(saved.error);
          return;
        }
      }
      const result = await completeOnboarding();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      track("onboarding_step_completed", { step: "story", skipped: !saveStory });
      track("onboarding_completed");
      move("done");
    } catch {
      setError("We couldn’t finish setup. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function skip() {
    setPending(true);
    setError(null);
    try {
      const result = await skipOnboarding({
        currency: profile.currency,
        ...(timezone ? { timezone } : {}),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      track("onboarding_skipped");
      router.push("/dashboard");
    } catch {
      setError("We couldn’t open your dashboard. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function uploadPhoto(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP photo.");
      return;
    }
    setPhotoPending(true);
    setError(null);
    try {
      const compressed = await compressImage(file, { maxDimension: 1000 });
      const blob = await upload(compressed.name, compressed, {
        access: "public",
        handleUploadUrl: "/api/upload",
      });
      update("photoUrl", blob.url);
    } catch {
      setError("We couldn’t upload your photo. Please try again, or add it later.");
    } finally {
      setPhotoPending(false);
    }
  }

  async function copyLink() {
    const url = `https://${siteHost}/${profile.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error(`Couldn’t copy. Your link is ${url}`);
    }
  }

  const emptyClasses = (
    <div className={styles["emptyClasses"]}>
      <Leaf size={22} aria-hidden="true" />
      <h4>No upcoming classes right now</h4>
      <p>Your classes will appear here when you’re ready to share them.</p>
    </div>
  );
  const previewInstructor = {
    name: profile.name || "Your name",
    photoUrl: profile.photoUrl,
    bio: profile.bio,
    socials: profile.instagram ? [{ platform: "instagram", handle: profile.instagram }] : [],
  };
  // The page they'll actually get: Pro accounts start on Sage, everyone
  // else on Standard. Design changes happen later in the Design page.
  const preview = (
    <div className={styles["previewContent"]}>
      {canCustomize ? (
        <SagePreview
          instructor={{
            ...previewInstructor,
            themeColor: "#3e4935",
            pageTemplate: "SAGE",
            pageLayout: "CLASSIC",
          }}
          classes={[]}
          emptyState={emptyClasses}
          size="sm"
        />
      ) : (
        <PublicPagePreview
          instructor={{
            ...previewInstructor,
            themeColor: profile.themeColor,
            pageTemplate: "STANDARD",
            pageLayout: "CLASSIC",
          }}
          classes={[]}
          emptyState={emptyClasses}
          showSampleClasses={false}
          size="sm"
        />
      )}
    </div>
  );

  const styleOptions = [
    ...new Set([...specialtiesFor(profile.disciplines), ...profile.specialties]),
  ];

  return (
    <main className={styles["page"]}>
      <header className={styles["header"]}>
        <Link href="/" className={styles["logo"]} aria-label="Flowboc home">
          <Image src="/flowboc-brand-logo.png" alt="Flowboc" width={1439} height={379} priority />
        </Link>
      </header>
      <div className={styles["layout"]}>
        <div className={styles["main"]}>
          {step !== "done" && (
            <nav className={styles["progress"]} aria-label="Setup progress">
              {["Your page", "Photo & bio"].map((label, i) => (
                <span
                  key={label}
                  aria-current={steps.indexOf(step) === i ? "step" : undefined}
                  data-complete={steps.indexOf(step) > i}
                >
                  <span>{steps.indexOf(step) > i ? <Check size={12} /> : i + 1}</span>
                  <small>{label}</small>
                </span>
              ))}
            </nav>
          )}
          <motion.section
            key={step}
            initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3 }}
          >
            {step === "done" && (
              <div className={styles["success"]}>
                <Check size={28} />
              </div>
            )}
            <p className={styles["eyebrow"]}>{copy[step].eyebrow}</p>
            <h1 ref={heading} tabIndex={-1} className={styles["title"]}>
              {copy[step].title}
            </h1>
            <p className={styles["intro"]}>{copy[step].body}</p>
            {error && (
              <p role="alert" className={styles["error"]}>
                {error}
              </p>
            )}

            {step === "page" && (
              <form onSubmit={(event) => void savePage(event)} className={styles["form"]}>
                <div>
                  <Label htmlFor="pname">Your name</Label>
                  <Input
                    id="pname"
                    autoComplete="name"
                    value={profile.name}
                    onChange={(e) => updateName(e.target.value)}
                    required
                    maxLength={120}
                    placeholder="The name students know you by"
                  />
                </div>

                <fieldset>
                  <legend>
                    What do you teach?{" "}
                    <span className={styles["optional"]}>Choose all that apply</span>
                  </legend>
                  <div className={styles["specialties"]}>
                    {DISCIPLINE_ORDER.map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={profile.disciplines.includes(item)}
                        onClick={() =>
                          update(
                            "disciplines",
                            profile.disciplines.includes(item)
                              ? profile.disciplines.filter((value) => value !== item)
                              : [...profile.disciplines, item],
                          )
                        }
                      >
                        {DISCIPLINES[item].label}
                      </button>
                    ))}
                  </div>
                  {profile.disciplines.length > 0 && !showStyles && (
                    <button
                      type="button"
                      className={styles["textButton"]}
                      onClick={() => setShowStyles(true)}
                    >
                      + Add your styles
                    </button>
                  )}
                </fieldset>

                {showStyles && styleOptions.length > 0 && (
                  <fieldset>
                    <legend>
                      Your styles <span className={styles["optional"]}>Optional</span>
                    </legend>
                    <div className={styles["specialties"]}>
                      {styleOptions.map((item) => (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={profile.specialties.includes(item)}
                          onClick={() =>
                            update(
                              "specialties",
                              profile.specialties.includes(item)
                                ? profile.specialties.filter((value) => value !== item)
                                : [...profile.specialties, item],
                            )
                          }
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                <div>
                  <Label htmlFor="slug">Your page link</Label>
                  {editingSlug ? (
                    <div className={styles["slugEdit"]}>
                      <span>{siteHost}/</span>
                      <Input
                        id="slug"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={profile.slug}
                        onChange={(e) => {
                          slugTouched.current = true;
                          update("slug", e.target.value.toLowerCase());
                        }}
                        required
                        aria-describedby="slug-status"
                      />
                    </div>
                  ) : (
                    <div className={styles["slugLine"]}>
                      <span id="slug" className={styles["slugValue"]}>
                        {siteHost}/<strong>{profile.slug}</strong>
                      </span>
                      <button
                        type="button"
                        className={styles["textButton"]}
                        onClick={() => setEditingSlug(true)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                    </div>
                  )}
                  <p
                    id="slug-status"
                    role="status"
                    className={slugStatus.ok ? styles["note"] : styles["slugError"]}
                  >
                    {slugStatus.checking ? (
                      "Checking…"
                    ) : slugStatus.ok ? (
                      <>
                        <Check size={13} aria-hidden="true" /> Available
                      </>
                    ) : (
                      <>
                        <X size={13} aria-hidden="true" /> {slugStatus.message}
                      </>
                    )}
                  </p>
                </div>

                <details className={styles["mobilePreview"]}>
                  <summary>
                    <Eye size={16} /> Preview your page
                  </summary>
                  <div>{preview}</div>
                </details>

                <div className={styles["actions"]}>
                  <Button
                    className={styles["primary"]}
                    type="submit"
                    disabled={pending || !profile.name.trim() || !slugStatus.ok}
                  >
                    {pending ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        Continue <ArrowRight size={16} />
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => void skip()}
                  >
                    Skip for now
                  </Button>
                </div>
              </form>
            )}

            {step === "story" && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void finish(true);
                }}
                className={styles["form"]}
              >
                <div className={styles["photoUpload"]}>
                  {profile.photoUrl ? (
                    <img src={profile.photoUrl} alt="Your profile photo" />
                  ) : (
                    <span>
                      <ImagePlus size={24} />
                    </span>
                  )}
                  <div>
                    <label htmlFor="profile-photo" className={styles["uploadLabel"]}>
                      {photoPending
                        ? "Uploading your photo…"
                        : profile.photoUrl
                          ? "Change photo"
                          : "Add your photo"}
                    </label>
                    <input
                      id="profile-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={photoPending || pending}
                      onChange={(e) => {
                        void uploadPhoto(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <p className={styles["note"]}>JPG, PNG, or WebP.</p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="bio">A line about your teaching</Label>
                  <Textarea
                    id="bio"
                    rows={2}
                    value={profile.bio}
                    onChange={(e) => update("bio", e.target.value)}
                    maxLength={1500}
                    placeholder="I help people slow down, move mindfully, and find their own rhythm."
                  />
                </div>
                <div>
                  <Label htmlFor="ig">
                    Instagram <span className={styles["optional"]}>Optional</span>
                  </Label>
                  <Input
                    id="ig"
                    value={profile.instagram}
                    onChange={(e) => update("instagram", e.target.value)}
                    placeholder="@yourhandle"
                    autoCapitalize="none"
                  />
                </div>

                <details className={styles["mobilePreview"]}>
                  <summary>
                    <Eye size={16} /> Preview your page
                  </summary>
                  <div>{preview}</div>
                </details>

                <div className={styles["actions"]}>
                  <Button
                    className={styles["primary"]}
                    type="submit"
                    disabled={pending || photoPending}
                  >
                    {pending ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        Finish <ArrowRight size={16} />
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending || photoPending}
                    onClick={() => void finish(false)}
                  >
                    Skip this step
                  </Button>
                </div>
                <button
                  type="button"
                  className={styles["textButton"]}
                  disabled={pending}
                  onClick={() => move("page")}
                >
                  <ArrowLeft size={13} /> Back
                </button>
              </form>
            )}

            {step === "done" && (
              <>
                <div className={styles["readyRow"]}>
                  <p className={styles["readyLink"]}>
                    {siteHost}/{profile.slug}
                  </p>
                  <Button type="button" variant="quiet" size="sm" onClick={() => void copyLink()}>
                    <Copy size={14} /> Copy link
                  </Button>
                </div>
                <div className={styles["actions"]}>
                  <Button asChild className={styles["primary"]}>
                    <Link href="/dashboard/classes/new">
                      Create your first class <ArrowRight size={16} />
                    </Link>
                  </Button>
                  <Button asChild variant="ghost">
                    <Link href="/dashboard">Go to my dashboard</Link>
                  </Button>
                </div>
                <p className={styles["note"]}>
                  You can connect payouts, change your design, and add more details from your
                  dashboard.
                </p>
              </>
            )}
          </motion.section>
        </div>
        <aside className={styles["aside"]}>
          <div className={styles["previewHeading"]}>
            <Eye size={16} /> Your page
          </div>
          {preview}
        </aside>
      </div>
    </main>
  );
}
