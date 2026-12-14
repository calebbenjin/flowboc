import type { Metadata } from "next";
import { LaunchDialogProvider } from "@/components/landing/launch/LaunchDialogContext";
import { LaunchNavbar } from "@/components/landing/launch/LaunchNavbar";
import { Plans } from "@/components/landing/launch/Plans";
import { LaunchFinalCTA } from "@/components/landing/launch/LaunchFinalCTA";
import { LaunchFooter } from "@/components/landing/launch/LaunchFooter";
import { TawkToWidget } from "@/components/landing/TawkToWidget";
import { getLandingPlansByCurrency } from "@/lib/subscription-plans";
import { Providers } from "@/app/providers";
import { JsonLd } from "@/components/JsonLd";
import { siteName, siteUrl } from "@/lib/site";
import { TRIAL_DAYS } from "@/lib/trial";

const billingFaqs: [string, string][] = [
  [
    "Which currencies can I pay for Flowboc in?",
    "Your local currency: Nigerian naira, Ghanaian cedi, Kenyan shilling, South African rand or West African CFA franc.",
  ],
  [
    "Is there a free trial?",
    `Yes. Every plan starts with a ${TRIAL_DAYS}-day free trial, no card required.`,
  ],
  [
    "Does Flowboc take a commission on my class payments?",
    "No. You pay the subscription only; the payment provider (Paystack) charges its usual fee on each student payment.",
  ],
  [
    "Can I pay yearly?",
    "Yes. Annual plans are billed upfront and cost less per month than paying monthly.",
  ],
];

// The root layout's title template appends "| Flowboc"; social cards don't
// use the template, so they get the brand name spelled out.
const title = "Pricing";
const socialTitle = "Flowboc pricing";
const description =
  "Simple plans for independent yoga, pilates, barre and fitness instructors across Africa, priced in naira, cedi, shilling, rand and CFA. Start with a 14-day free trial.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: socialTitle,
    description,
    type: "website",
    url: "/pricing",
    siteName: "Flowboc",
  },
  twitter: { card: "summary_large_image", title: socialTitle, description },
};

export default async function PricingPage() {
  // Every local currency with full pricing set — the client picks which
  // one to show (see LaunchDialogProvider).
  const plansByCurrency = await getLandingPlansByCurrency();

  // Every tier × interval in every currency, so "how much is Flowboc in
  // Kenya" has a machine-readable answer.
  const offers = Object.entries(plansByCurrency).flatMap(([currency, plans]) =>
    (["STARTER", "PRO"] as const).flatMap((tier) =>
      (["MONTHLY", "ANNUAL"] as const).flatMap((interval) => {
        const plan = plans?.[tier][interval];
        if (!plan) return [];
        const name = `${tier === "STARTER" ? "Starter" : "Pro"} (${interval.toLowerCase()})`;
        return [
          {
            "@type": "Offer",
            name,
            price: plan.price,
            priceCurrency: currency,
            url: `${siteUrl}/pricing`,
          },
        ];
      }),
    ),
  );
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#software`,
        name: siteName,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": `${siteUrl}/#organization` },
        offers,
      },
      {
        "@type": "FAQPage",
        mainEntity: billingFaqs.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <Providers>
      <JsonLd data={jsonLd} />
      <LaunchDialogProvider plansByCurrency={plansByCurrency}>
        <div className="min-h-screen overflow-x-clip bg-[#fcfbf7]">
          <LaunchNavbar />
          <main>
            <Plans />
            {/* Visible copy of billingFaqs: FAQ structured data has to match
                what's on the page. */}
            <section className="px-5 pb-16 sm:px-8">
              <div className="mx-auto max-w-[760px]">
                <h2 className="display text-3xl text-[#272334]">Billing questions</h2>
                <dl className="mt-6 space-y-4">
                  {billingFaqs.map(([q, a]) => (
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
