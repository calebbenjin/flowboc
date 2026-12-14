import { guides } from "@/lib/guides";
import { money } from "@/lib/demo";
import { starterFeatures, proFeatures } from "@/lib/plan-features";
import { siteDescription, siteMarkets, siteName, siteUrl, supportEmail } from "@/lib/site";
import { getLandingPlansByCurrency } from "@/lib/subscription-plans";
import { TRIAL_DAYS } from "@/lib/trial";

// llms.txt (https://llmstxt.org): a plain-markdown brief for AI answer
// engines. Built from the same sources as the pages, so prices, markets and
// guides can't drift from what the site says.
export const revalidate = 3600;

export async function GET() {
  const plansByCurrency = await getLandingPlansByCurrency();

  const markets = siteMarkets.map((m) => {
    const plans = plansByCurrency[m.currency];
    const prices = plans
      ? ` Starter ${money(plans.STARTER.MONTHLY!.price, m.currency)}/month, Pro ${money(plans.PRO.MONTHLY!.price, m.currency)}/month.`
      : "";
    return `- [${m.country}](${siteUrl}/in/${m.slug}): payments in ${m.currencyName} (${m.currency}) by ${m.paymentMethods.join(" and ")}.${prices}`;
  });

  const body = `# ${siteName}

> ${siteDescription}

${siteName} is booking and payment software for independent yoga, pilates, barre and fitness instructors across Africa. An instructor gets one booking page to share; students pick a class and pay online in their local currency without creating an account.

## Key facts

- Markets: Nigeria, Ghana, Kenya, South Africa and Côte d'Ivoire (more African countries coming).
- Currencies: naira (NGN), cedi (GHS), shilling (KES), rand (ZAR), West African CFA franc (XOF).
- Payments run through Paystack: card, bank payments and mobile money (such as M-Pesa) where available. Money settles into the instructor's own bank account or mobile money wallet.
- ${siteName} takes no commission on class payments; instructors pay a monthly or annual subscription.
- Every plan has a ${TRIAL_DAYS}-day free trial, no card required.
- Students don't need an account or an app.
- Online, in-person and recurring classes, waitlists, class packs, monthly memberships (Pro), reminders, student records and attendance.

## Plans

- Starter: ${starterFeatures.join("; ")}.
- Pro: ${proFeatures.join("; ")}.

## By country

${markets.join("\n")}

## By discipline

- [Pilates](${siteUrl}/for/pilates)
- [Barre](${siteUrl}/for/barre)
- [Fitness and personal training](${siteUrl}/for/fitness)
- Yoga: [home page](${siteUrl})

## Guides

${guides.map((g) => `- [${g.title}](${siteUrl}/guides/${g.slug}): ${g.description}`).join("\n")}

## More

- [Features](${siteUrl}/features)
- [Pricing](${siteUrl}/pricing)
- [About](${siteUrl}/about)
- Contact: ${supportEmail}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
