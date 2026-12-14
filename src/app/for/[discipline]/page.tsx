import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarClock,
  Layers,
  MapPin,
  Repeat,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LaunchDialogProvider } from "@/components/landing/launch/LaunchDialogContext";
import { LaunchNavbar } from "@/components/landing/launch/LaunchNavbar";
import { LaunchFinalCTA } from "@/components/landing/launch/LaunchFinalCTA";
import { LaunchFooter } from "@/components/landing/launch/LaunchFooter";
import { TawkToWidget } from "@/components/landing/TawkToWidget";
import { Providers } from "@/app/providers";
import { JsonLd } from "@/components/JsonLd";
import { siteName, siteUrl } from "@/lib/site";

// One landing page per discipline beyond yoga (yoga is the homepage), for
// search ("pilates booking app Lagos") and for outreach links. Copy only
// claims what Flowboc does today.
type Page = {
  label: string;
  title: string;
  description: string;
  headline: string;
  accent: string;
  intro: string;
  points: { icon: LucideIcon; name: string; body: string }[];
  // Shown on the page and published as FAQPage data, so answer engines
  // can quote a direct answer.
  faqs: [string, string][];
  // Pages for disciplines outside the launch set stay reachable but out of
  // search results until they're back.
  noindex?: boolean;
};

const shared = {
  payments: {
    icon: Wallet,
    name: "Paid before they arrive",
    body: "Students pay online in naira, cedi, shilling, rand or CFA, straight to your account. No account for them to create.",
  },
  reminders: {
    icon: CalendarClock,
    name: "Reminders sent for you",
    body: "Every booking gets a confirmation and a reminder before class, so fewer people forget to turn up.",
  },
};

const sharedFaqs: [string, string][] = [
  [
    "Which countries does Flowboc work in?",
    "Flowboc works across Africa. Online payments are live in Nigeria, Ghana, Kenya, South Africa and Côte d'Ivoire, in naira, cedi, shilling, rand and CFA, by card, bank or mobile money where available.",
  ],
  [
    "Do my students need an account?",
    "No. Students pick a class, enter their name and email, and pay. There is nothing to download.",
  ],
];

const pages: Record<string, Page> = {
  pilates: {
    label: "Pilates",
    title: "Booking software for pilates instructors",
    description:
      "Take bookings and payments for mat and reformer pilates. Sell class packs, cap each class at the reformers you have, and get paid in your local currency.",
    headline: "Bookings for your pilates classes,",
    accent: "reformer spots included.",
    intro:
      "Mat or reformer, studio or living room: one link where students see your schedule, book a spot and pay.",
    points: [
      {
        icon: Users,
        name: "Never overbook a reformer",
        body: "Set each class to the number of machines you have. When it’s full, students join the waitlist.",
      },
      {
        icon: Layers,
        name: "Class packs",
        body: "Sell 5 or 10 classes up front. Students book with their pack and Flowboc counts what’s left.",
      },
      shared.payments,
      shared.reminders,
    ],
    faqs: [
      [
        "Can I cap a pilates class at the number of reformers I have?",
        "Yes. Set each class's capacity to your number of machines. When it's full, new students join the waitlist instead of overbooking.",
      ],
      [
        "Can pilates students pay with a class pack?",
        "Yes. Sell packs of 5 or 10 classes; students book with their pack and Flowboc tracks how many classes they have left.",
      ],
      ...sharedFaqs,
    ],
  },
  barre: {
    label: "Barre",
    title: "Booking software for barre instructors",
    description:
      "Run your barre classes from one booking link. Weekly schedules, class packs, online payments and reminders for independent barre instructors.",
    headline: "Bookings for your barre classes,",
    accent: "all in one link.",
    intro:
      "Share your weekly schedule, let students book and pay in seconds, and keep everyone who comes back on one student list.",
    points: [
      {
        icon: Repeat,
        name: "A weekly schedule in minutes",
        body: "Create a recurring class once and every date is ready to book.",
      },
      {
        icon: Layers,
        name: "Class packs",
        body: "Reward regulars with a 10-class pack. Flowboc keeps track of what each student has left.",
      },
      shared.payments,
      shared.reminders,
    ],
    faqs: [
      [
        "Can I set up a weekly barre schedule?",
        "Yes. Create a recurring class once and every date is published and bookable.",
      ],
      [
        "Can I sell barre class packs?",
        "Yes. Class packs are included on every plan, and Flowboc counts what each student has left.",
      ],
      ...sharedFaqs,
    ],
  },
  fitness: {
    label: "Fitness",
    title: "Booking software for fitness instructors and personal trainers",
    description:
      "HIIT, bootcamps, strength and personal training. Take bookings, sell class packs and monthly memberships, and get paid in your local currency.",
    headline: "Bookings for your fitness classes,",
    accent: "from bootcamp to 1:1.",
    intro:
      "Outdoor bootcamps, gym classes or personal training: give clients one link to book, pay and keep coming back.",
    points: [
      {
        icon: MapPin,
        name: "Wherever you train",
        body: "Parks, gyms, estates or online. Each class shows the place, the time and the spots left.",
      },
      {
        icon: Layers,
        name: "Packs and memberships",
        body: "Sell 10-session packs, or a monthly membership for clients who train with you every week.",
      },
      shared.payments,
      shared.reminders,
    ],
    faqs: [
      [
        "Can personal trainers use Flowboc for 1:1 sessions?",
        "Yes. Set a session's capacity to one for personal training, or run group classes and bootcamps alongside.",
      ],
      [
        "Can I sell monthly memberships to fitness clients?",
        "Yes. Monthly memberships are on the Pro plan; session packs are on every plan.",
      ],
      ...sharedFaqs,
    ],
  },
  dance: {
    label: "Dance",
    title: "Booking software for dance instructors",
    description:
      "Afrobeats, salsa, ballet and more. Take bookings and payments for your dance classes and workshops, sell class packs, and send reminders automatically.",
    headline: "Bookings for your dance classes,",
    accent: "all in one link.",
    intro:
      "Weekly classes, one-off workshops or a beginners’ series: one page where students pick a class and pay.",
    points: [
      {
        icon: Repeat,
        name: "Weekly classes and series",
        body: "Set up your regular slot once. Every date is bookable, with spots left on show.",
      },
      {
        icon: Layers,
        name: "Class packs",
        body: "Sell a pack of classes so regulars don’t pay each time. Flowboc counts what’s left.",
      },
      shared.payments,
      shared.reminders,
    ],
    faqs: [
      [
        "Can I take bookings for one-off dance workshops?",
        "Yes. Create a single class for a workshop, or a recurring class for your weekly slot.",
      ],
      ...sharedFaqs,
    ],
    noindex: true,
  },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(pages).map((discipline) => ({ discipline }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ discipline: string }>;
}): Promise<Metadata> {
  const { discipline } = await params;
  const page = pages[discipline];
  if (!page) return {};
  const path = `/for/${discipline}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: path },
    ...(page.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `Flowboc — ${page.title}`,
      description: page.description,
      type: "website",
      url: path,
      siteName: "Flowboc",
    },
    twitter: { card: "summary_large_image", title: page.title, description: page.description },
  };
}

export default async function DisciplinePage({
  params,
}: {
  params: Promise<{ discipline: string }>;
}) {
  const { discipline } = await params;
  const page = pages[discipline];
  if (!page) notFound();

  const url = `${siteUrl}/for/${discipline}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: siteName, item: siteUrl },
          { "@type": "ListItem", position: 2, name: page.title, item: url },
        ],
      },
    ],
  };

  return (
    <Providers>
      <JsonLd data={jsonLd} />
      <LaunchDialogProvider>
        <div className="min-h-screen overflow-x-clip bg-[#fcfbf7]">
          <LaunchNavbar />
          <main>
            <section className="px-5 pb-12 pt-16 sm:px-8 lg:pt-24">
              <div className="mx-auto max-w-[760px] text-center">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-primary">
                  For {page.label.toLowerCase()} instructors
                </p>
                <h1 className="display mt-4 text-4xl leading-[1.08] tracking-tight text-[#272334] sm:text-5xl">
                  {page.headline}
                  <br />
                  <em className="font-normal italic text-primary">{page.accent}</em>
                </h1>
                <p className="mt-5 text-lg leading-[1.85] text-[#716277]">{page.intro}</p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
                  <Button asChild size="xl" className="bg-[#6355ff] text-white hover:bg-[#5042e5]">
                    <Link href="/auth">Start your free trial</Link>
                  </Button>
                  <Link
                    href="/pricing"
                    className="text-sm font-medium text-primary underline-offset-2 hover:underline"
                  >
                    See pricing
                  </Link>
                </div>
              </div>
            </section>

            <section className="px-5 pb-16 sm:px-8 lg:pb-24">
              <ul className="mx-auto grid w-full max-w-[1000px] gap-6 sm:grid-cols-2">
                {page.points.map((p) => (
                  <li
                    key={p.name}
                    className="flex gap-4 rounded-2xl border border-[#e9e2dc] bg-white p-6"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eeebff] text-primary">
                      <p.icon className="size-[18px]" strokeWidth={1.7} />
                    </span>
                    <div>
                      <h2 className="font-medium text-[#272334]">{p.name}</h2>
                      <p className="mt-1 text-sm leading-[1.75] text-[#716277]">{p.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mx-auto mt-10 max-w-[600px] text-center text-sm text-[#716277]">
                Everything else is on the{" "}
                <Link href="/features" className="text-primary underline-offset-2 hover:underline">
                  features page
                </Link>
                .
              </p>
              <div className="mx-auto mt-14 max-w-[760px]">
                <h2 className="display text-3xl text-[#272334]">Questions</h2>
                <dl className="mt-6 space-y-4">
                  {page.faqs.map(([q, a]) => (
                    <div key={q} className="rounded-2xl border border-[#e9e2dc] bg-white p-6">
                      <dt className="font-medium text-[#272334]">{q}</dt>
                      <dd className="mt-2 leading-[1.75] text-[#716277]">{a}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <LaunchFinalCTA />
          </main>
          <LaunchFooter />
        </div>
        <TawkToWidget />
      </LaunchDialogProvider>
    </Providers>
  );
}
