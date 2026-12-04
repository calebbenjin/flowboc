import { escapeEmailText } from "@/lib/newsletter/content";
import { Resend } from "resend";
import { formatClassDate, formatClassTime } from "@/lib/format-class-time";
import { contactEmail, supportEmail } from "@/lib/site";
import { emailButton, emailCode, emailLayout, newsletterLayout } from "@/lib/email-layout";
import type { CurrencyCode } from "@/generated/prisma/enums";

// Same symbols as src/lib/demo.ts's `money` — duplicated rather than
// imported since that module pulls in demo image assets not meant for a
// server-only context like this one.
const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
  ZAR: "R",
  KES: "KSh",
  GHS: "₵",
  XOF: "CFA",
};

function money(amount: number, currency: CurrencyCode): string {
  return `${CURRENCY_SYMBOLS[currency]}${amount.toLocaleString("en-US")}`;
}

const resend = new Resend(process.env["RESEND_API_KEY"]);

// flowboc.com is verified with Resend, so this can deliver to any
// recipient — the shared onboarding@resend.dev sandbox sender (used before
// verification) could only deliver to the address on the Resend account.
const FROM = "Flowboc <notifications@flowboc.com>";

const TEXT_FOOTER = `\n\n—\nFlowboc\n${supportEmail}`;

type ClassTiming = { startAt: Date; timezone: string };

function whenLine(cls: ClassTiming): string {
  return `${formatClassDate(cls, "long")} at ${formatClassTime(cls)}`;
}

async function dispatch(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}) {
  if (process.env["NODE_ENV"] !== "production") {
    console.log(`[email] to=${params.to} subject="${params.subject}"\n${params.text}`);
  }

  const { error } = await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
    ...(params.replyTo ? { replyTo: params.replyTo } : {}),
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

// Raw send for internal/ops notifications that don't need the customer-facing
// branded layout (e.g. contact form alerts to the support inbox).
async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}) {
  await dispatch(params);
}

// Branded send for every customer-facing automated email — wraps bodyHtml in
// the shared flowboc layout and appends a consistent text footer.
async function sendBrandedEmail(params: {
  to: string;
  subject: string;
  heading: string;
  bodyHtml: string;
  preheader?: string;
  eyebrow?: string;
  text: string;
}) {
  await dispatch({
    to: params.to,
    subject: params.subject,
    html: emailLayout({
      heading: params.heading,
      bodyHtml: params.bodyHtml,
      ...(params.preheader ? { preheader: params.preheader } : {}),
      ...(params.eyebrow ? { eyebrow: params.eyebrow } : {}),
    }),
    text: `${params.text}${TEXT_FOOTER}`,
  });
}

export async function sendOtpEmail(to: string, code: string) {
  await sendBrandedEmail({
    to,
    subject: "Your Flowboc verification code",
    heading: "A little step. You’re nearly in.",
    eyebrow: "WELCOME TO FLOWBOC",
    preheader: "Your verification code is ready. It expires in 10 minutes.",
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    bodyHtml: `<p>Let’s make this space yours. Enter the code below to verify your email and continue.</p>${emailCode(code)}<p style="font-size:13px;line-height:21px;color:#70677c;">This code expires in 10 minutes. Keep it private. If you didn’t request it, you can ignore this email.</p>`,
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await sendBrandedEmail({
    to,
    subject: "Reset your Flowboc password",
    heading: "Let’s get you back in.",
    eyebrow: "YOUR ACCOUNT",
    preheader: "Reset your password and return to your teaching space.",
    text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, you can ignore this email.`,
    bodyHtml: `<p>We received a request to reset your Flowboc password. Choose a new one and return to your teaching space.</p>${emailButton("Reset my password", resetUrl)}<p style="font-size:13px;line-height:21px;color:#70677c;">This link expires in 1 hour. If you didn’t request a reset, you can ignore this email. Your password will stay the same.</p>`,
  });
}

export async function sendContactNotificationEmail(input: {
  name: string;
  email: string;
  subject: string | null;
  message: string;
}) {
  const subjectLine = input.subject ? `Contact form: ${input.subject}` : "New contact form message";
  await sendEmail({
    to: contactEmail,
    replyTo: input.email,
    subject: subjectLine,
    text: `From: ${input.name} <${input.email}>\n\n${input.message}`,
    html: `<p>From: ${escapeEmailText(input.name)} &lt;${escapeEmailText(input.email)}&gt;</p><p>${escapeEmailText(input.message).replace(/\n/g, "<br>")}</p>`,
  });
}

export async function sendFeedbackNotificationEmail(input: {
  instructorName: string;
  instructorEmail: string;
  message: string;
}) {
  await sendEmail({
    to: supportEmail,
    subject: `Dashboard feedback: ${input.instructorName}`,
    text: `From: ${input.instructorName} <${input.instructorEmail}>\n\n${input.message}`,
    html: `<p>From: ${input.instructorName} &lt;${input.instructorEmail}&gt;</p><p>${input.message.replace(/\n/g, "<br>")}</p>`,
  });
}

// Sent when a booking is created — payments aren't wired up yet (a later
// batch), so this confirms the reservation rather than a completed
// payment.
export async function sendBookingConfirmationEmail(
  input: {
    to: string;
    studentName: string;
    className: string;
    instructorName: string;
    location: string | null;
  } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `You're booked: ${input.className}`,
    heading: "Your place is waiting.",
    text: `Hi ${input.studentName},\n\nYou're booked for ${input.className} with ${input.instructorName} on ${when}${input.location ? ` at ${input.location}` : ""}.\n\nSee you there!`,
    bodyHtml: `<p>Hi ${input.studentName},</p><p>You're booked for <strong>${input.className}</strong> with ${input.instructorName} on ${when}${input.location ? ` at ${input.location}` : ""}.</p><p>A little time to breathe, move, and reconnect. See you on the mat.</p>`,
  });
}

export async function sendInstructorNewBookingEmail(
  input: { to: string; studentName: string; className: string } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `New booking: ${input.studentName} for ${input.className}`,
    heading: "Someone’s making space for you.",
    text: `${input.studentName} just booked ${input.className} on ${when}.`,
    bodyHtml: `<p><strong>${input.studentName}</strong> just booked <strong>${input.className}</strong> on ${when}.</p>`,
  });
}

export async function sendCapacityReachedEmail(
  input: { to: string; className: string; capacity: number } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `${input.className} is fully booked`,
    heading: "Every space has a name.",
    text: `${input.className} on ${when} just hit its capacity of ${input.capacity}. New students will be offered the waitlist.`,
    bodyHtml: `<p><strong>${input.className}</strong> on ${when} just hit its capacity of ${input.capacity}. New students will be offered the waitlist.</p>`,
  });
}

export async function sendCancellationEmail(
  input: {
    to: string;
    studentName: string;
    className: string;
    instructorName: string;
  } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `Cancelled: ${input.className}`,
    heading: "Booking cancelled",
    text: `Hi ${input.studentName},\n\nYour booking for ${input.className} with ${input.instructorName} on ${when} has been cancelled.`,
    bodyHtml: `<p>Hi ${input.studentName},</p><p>Your booking for <strong>${input.className}</strong> with ${input.instructorName} on ${when} has been cancelled.</p>`,
  });
}

export async function sendWaitlistSpotOpenEmail(
  input: { to: string; name: string; className: string; bookUrl: string } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `A spot opened up: ${input.className}`,
    heading: "A spot opened up!",
    text: `Hi ${input.name},\n\nA spot just opened up for ${input.className} on ${when}. Book it before it's gone: ${input.bookUrl}`,
    bodyHtml: `<p>Hi ${input.name},</p><p>A spot just opened up for <strong>${input.className}</strong> on ${when}.</p>${emailButton("Book your spot", input.bookUrl)}`,
  });
}

// Reasonable-effort plain-text fallback for the rich-text campaign body —
// not a full HTML parser, just enough to turn the composer's HTML into
// readable text for clients that render text/plain.
export function stripHtml(html: string): string {
  return html
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildNewsletterHtml(bodyHtml: string, instructorName: string, unsubscribeUrl: string) {
  return newsletterLayout({
    bodyHtml,
    footerHtml: `You're receiving this because you subscribed to updates from ${escapeEmailText(instructorName)}. <a href="${escapeEmailText(unsubscribeUrl)}" style="color:#8a8171;">Unsubscribe</a>`,
  });
}

function buildNewsletterText(bodyHtml: string, instructorName: string, unsubscribeUrl: string) {
  const textWithLinks = bodyHtml.replace(
    /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_, href: string, label: string) => `${label} (${href})`,
  );
  return `${stripHtml(textWithLinks)}\n\n—\nYou're receiving this because you subscribed to updates from ${instructorName} on Flowboc.\nUnsubscribe: ${unsubscribeUrl}`;
}

export function buildNewsletterEmail(input: {
  to: string;
  subject: string;
  bodyHtml: string;
  instructorName: string;
  unsubscribeUrl: string;
}) {
  return {
    from: FROM,
    to: input.to,
    subject: input.subject,
    html: buildNewsletterHtml(input.bodyHtml, input.instructorName, input.unsubscribeUrl),
    text: buildNewsletterText(input.bodyHtml, input.instructorName, input.unsubscribeUrl),
  };
}

const BATCH_CHUNK_SIZE = 100;

// No queue/job runner in this stack — sending happens synchronously inside
// the server action that calls this. Fine for lists up to a few hundred
// subscribers; larger lists should move to a cron-batch pattern (like
// /api/cron/release-expired-reservations processes N rows per tick).
export async function sendNewsletterBatch(
  emails: { from: string; to: string; subject: string; html: string; text: string }[],
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < emails.length; i += BATCH_CHUNK_SIZE) {
    const chunk = emails.slice(i, i + BATCH_CHUNK_SIZE);

    if (process.env["NODE_ENV"] !== "production") {
      console.log(`[email] newsletter batch of ${chunk.length}`);
    }

    try {
      const { data, error } = await resend.batch.send(chunk);
      if (error) {
        failed += chunk.length;
      } else {
        sent += data.data.length;
        failed += chunk.length - data.data.length;
      }
    } catch (err) {
      // A thrown error (network blip, timeout) is just as possible as a
      // structured {error} response — without this, one bad chunk aborts
      // the whole send and loses the sent/failed count for every chunk
      // already delivered before it.
      console.error("Newsletter batch chunk failed to send:", err);
      failed += chunk.length;
    }

    if (i + BATCH_CHUNK_SIZE < emails.length) {
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  return { sent, failed };
}

export async function sendVideoCallBookingEmail(input: {
  to: string;
  studentName: string;
  instructorName: string;
  instructorEmail: string;
  offerTitle: string;
  meetingLink: string;
  // Null for a free call — paid rows always carry both or neither.
  amount: number | null;
  currency: CurrencyCode | null;
}) {
  const paidLine =
    input.amount && input.currency
      ? `We've received your payment of ${money(input.amount, input.currency)}.`
      : "This is a free call — no payment needed.";

  await sendBrandedEmail({
    to: input.to,
    subject: `You're booked: ${input.offerTitle}`,
    heading: "Your place is waiting.",
    text: `Hi ${input.studentName},\n\nYou're confirmed for "${input.offerTitle}", a 1:1 video call with ${input.instructorName}. ${paidLine}\n\nThis link isn't a live meeting room yet — it's where you'll pick a time that works for both of you. ${input.instructorName} will confirm the exact time with you directly.\n\nPick a time: ${input.meetingLink}\n\nQuestions about your booking? Reach ${input.instructorName} directly at ${input.instructorEmail}.`,
    bodyHtml: `<p>Hi ${input.studentName},</p><p>You're confirmed for <strong>${input.offerTitle}</strong>, a 1:1 video call with ${input.instructorName}. ${paidLine}</p><p>This link isn't a live meeting room yet — it's where you'll pick a time that works for both of you. ${input.instructorName} will confirm the exact time with you directly.</p>${emailButton("Pick a time", input.meetingLink)}<p style="font-size:13px;line-height:21px;color:#70677c;">Questions about your booking? Reach ${input.instructorName} directly at <a href="mailto:${input.instructorEmail}" style="color:#8a8171;">${input.instructorEmail}</a>.</p>`,
  });
}

export async function sendInstructorNewVideoCallBookingEmail(input: {
  to: string;
  studentName: string;
  studentEmail: string;
  offerTitle: string;
  amount: number | null;
  currency: CurrencyCode | null;
}) {
  const paidLine =
    input.amount && input.currency ? `and paid ${money(input.amount, input.currency)}` : "(free)";

  await sendBrandedEmail({
    to: input.to,
    subject: `New video call booking: ${input.studentName}`,
    heading: "Someone’s making space for you.",
    text: `${input.studentName} (${input.studentEmail}) just booked "${input.offerTitle}" ${paidLine}.\n\nReach out to ${input.studentEmail} to confirm a time that works for both of you.`,
    bodyHtml: `<p><strong>${input.studentName}</strong> (<a href="mailto:${input.studentEmail}" style="color:#2e2a24;">${input.studentEmail}</a>) just booked <strong>${input.offerTitle}</strong> ${paidLine}.</p><p>Reach out to them directly to confirm a time that works for both of you.</p>`,
  });
}

export async function sendEbookPurchaseEmail(input: {
  to: string;
  buyerName: string;
  instructorName: string;
  instructorEmail: string;
  offerTitle: string;
  downloadUrl: string;
  // 0 for a free ebook — paid rows always carry a positive amount.
  amount: number;
  currency: CurrencyCode;
}) {
  const paidLine =
    input.amount > 0
      ? `We've received your payment of ${money(input.amount, input.currency)}.`
      : "This one's free — no payment needed.";

  await sendBrandedEmail({
    to: input.to,
    subject: `Your download: ${input.offerTitle}`,
    heading: "A little inspiration, all yours.",
    text: `Hi ${input.buyerName},\n\nThanks for getting "${input.offerTitle}" from ${input.instructorName}. ${paidLine}\n\nDownload it here: ${input.downloadUrl}\n\nQuestions? Reach ${input.instructorName} directly at ${input.instructorEmail}.`,
    bodyHtml: `<p>Hi ${input.buyerName},</p><p>Thanks for getting <strong>${input.offerTitle}</strong> from ${input.instructorName}. ${paidLine}</p>${emailButton("Download now", input.downloadUrl)}<p style="font-size:13px;line-height:21px;color:#70677c;">Questions? Reach ${input.instructorName} directly at <a href="mailto:${input.instructorEmail}" style="color:#8a8171;">${input.instructorEmail}</a>.</p>`,
  });
}

export async function sendInstructorNewEbookSaleEmail(input: {
  to: string;
  buyerName: string;
  buyerEmail: string;
  offerTitle: string;
  amount: number;
  currency: CurrencyCode;
}) {
  const paidLine = input.amount > 0 ? `and paid ${money(input.amount, input.currency)}` : "(free)";

  await sendBrandedEmail({
    to: input.to,
    subject: `New ebook sale: ${input.buyerName}`,
    heading: "Your teaching is reaching further.",
    text: `${input.buyerName} (${input.buyerEmail}) just got "${input.offerTitle}" ${paidLine}.`,
    bodyHtml: `<p><strong>${input.buyerName}</strong> (<a href="mailto:${input.buyerEmail}" style="color:#2e2a24;">${input.buyerEmail}</a>) just got <strong>${input.offerTitle}</strong> ${paidLine}.</p>`,
  });
}

export async function sendClassReminderEmail(
  input: {
    to: string;
    studentName: string;
    className: string;
    location: string | null;
  } & ClassTiming,
) {
  const when = whenLine(input);
  await sendBrandedEmail({
    to: input.to,
    subject: `Reminder: ${input.className} is coming up`,
    heading: "A little time for your practice.",
    text: `Hi ${input.studentName},\n\nJust a reminder — you're booked for ${input.className} on ${when}${input.location ? ` at ${input.location}` : ""}.`,
    bodyHtml: `<p>Hi ${input.studentName},</p><p>Just a reminder — you're booked for <strong>${input.className}</strong> on ${when}${input.location ? ` at ${input.location}` : ""}.</p>`,
  });
}

// ---- Class packs and memberships (see src/lib/passes.ts) ----

function passDate(date: Date, timezone: string): string {
  return formatClassDate({ startAt: date, timezone }, "long");
}

function passIncludes(input: { kind: "PACK" | "MEMBERSHIP"; credits: number | null }): string {
  if (input.credits === null) return "unlimited classes";
  const classes = `${input.credits} ${input.credits === 1 ? "class" : "classes"}`;
  return input.kind === "MEMBERSHIP" ? `${classes} a month` : classes;
}

export async function sendPassPurchaseEmail(input: {
  to: string;
  studentName: string;
  instructorName: string;
  passName: string;
  kind: "PACK" | "MEMBERSHIP";
  credits: number | null;
  startsAt: Date;
  expiresAt: Date;
  timezone: string;
  amount: number;
  currency: CurrencyCode;
  bookUrl: string;
  passesUrl: string;
}) {
  const name = escapeEmailText(input.studentName);
  const passName = escapeEmailText(input.passName);
  const instructor = escapeEmailText(input.instructorName);
  const includes = passIncludes(input);
  const until = passDate(input.expiresAt, input.timezone);
  const starts =
    input.startsAt.getTime() > Date.now() + 60_000
      ? ` It starts on ${passDate(input.startsAt, input.timezone)}, when your current one ends.`
      : "";

  await sendBrandedEmail({
    to: input.to,
    subject: `Your ${input.passName} is ready`,
    heading: "You’re all set.",
    preheader: `${includes}, until ${until}.`,
    text: `Hi ${input.studentName},\n\nThanks for buying ${input.passName} from ${input.instructorName} (${money(input.amount, input.currency)}). It includes ${includes} until ${until}.${starts}\n\nTo use it, book any class with this email address and choose "Use my pass": ${input.bookUrl}\n\nSee what's left on your pass: ${input.passesUrl}`,
    bodyHtml: `<p>Hi ${name},</p><p>Thanks for buying <strong>${passName}</strong> from ${instructor} (${money(input.amount, input.currency)}). It includes <strong>${includes}</strong> until ${until}.${starts}</p><p>To use it, book any class with this email address and choose <strong>Use my pass</strong>.</p>${emailButton("Book a class", input.bookUrl)}<p style="font-size:13px;line-height:21px;color:#70677c;">See what’s left on your pass any time: <a href="${input.passesUrl}" style="color:#6355ff;">${input.passesUrl}</a></p>`,
  });
}

export async function sendInstructorNewPassSaleEmail(input: {
  to: string;
  studentName: string;
  studentEmail: string;
  passName: string;
  amount: number;
  currency: CurrencyCode;
}) {
  const name = escapeEmailText(input.studentName);
  await sendBrandedEmail({
    to: input.to,
    subject: `New sale: ${input.passName}`,
    heading: "Someone’s coming back.",
    text: `${input.studentName} (${input.studentEmail}) just bought ${input.passName} for ${money(input.amount, input.currency)}.`,
    bodyHtml: `<p><strong>${name}</strong> (<a href="mailto:${input.studentEmail}" style="color:#2e2a24;">${escapeEmailText(input.studentEmail)}</a>) just bought <strong>${escapeEmailText(input.passName)}</strong> for ${money(input.amount, input.currency)}.</p>`,
  });
}

export async function sendStudentCodeEmail(input: {
  to: string;
  code: string;
  instructorName: string;
}) {
  await sendBrandedEmail({
    to: input.to,
    subject: `${input.code} is your code for ${input.instructorName}`,
    heading: "Here’s your code.",
    preheader: "It expires in 10 minutes.",
    text: `Your code is ${input.code}. Enter it to use your pass with ${input.instructorName}. It expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
    bodyHtml: `<p>Enter this code to use your pass with ${escapeEmailText(input.instructorName)}.</p>${emailCode(input.code)}<p style="font-size:13px;line-height:21px;color:#70677c;">It expires in 10 minutes. If you didn’t ask for it, you can ignore this email.</p>`,
  });
}

export async function sendPassExpiringEmail(input: {
  to: string;
  studentName: string;
  instructorName: string;
  passName: string;
  left: number;
  expiresAt: Date;
  timezone: string;
  bookUrl: string;
}) {
  const until = passDate(input.expiresAt, input.timezone);
  const classes = `${input.left} ${input.left === 1 ? "class" : "classes"}`;
  await sendBrandedEmail({
    to: input.to,
    subject: `${classes} left on your ${input.passName}`,
    heading: "Don’t let these go to waste.",
    text: `Hi ${input.studentName},\n\nYou still have ${classes} on ${input.passName} with ${input.instructorName}. It expires on ${until}.\n\nBook a class: ${input.bookUrl}`,
    bodyHtml: `<p>Hi ${escapeEmailText(input.studentName)},</p><p>You still have <strong>${classes}</strong> on ${escapeEmailText(input.passName)} with ${escapeEmailText(input.instructorName)}. It expires on ${until}.</p>${emailButton("Book a class", input.bookUrl)}`,
  });
}

export async function sendMembershipRenewalEmail(input: {
  to: string;
  studentName: string;
  instructorName: string;
  passName: string;
  amount: number;
  currency: CurrencyCode;
  expiresAt: Date;
  timezone: string;
  renewUrl: string;
}) {
  const until = passDate(input.expiresAt, input.timezone);
  const price = money(input.amount, input.currency);
  await sendBrandedEmail({
    to: input.to,
    subject: `Renew your ${input.passName}`,
    heading: "Ready for another month?",
    text: `Hi ${input.studentName},\n\nYour ${input.passName} with ${input.instructorName} ends on ${until}. Renew for ${price} to keep booking. The new month starts when this one ends.\n\nRenew: ${input.renewUrl}\n\nNot renewing? You don't need to do anything.`,
    bodyHtml: `<p>Hi ${escapeEmailText(input.studentName)},</p><p>Your <strong>${escapeEmailText(input.passName)}</strong> with ${escapeEmailText(input.instructorName)} ends on ${until}. Renew for ${price} to keep booking. The new month starts when this one ends.</p>${emailButton(`Renew for ${price}`, input.renewUrl)}<p style="font-size:13px;line-height:21px;color:#70677c;">Not renewing? You don’t need to do anything.</p>`,
  });
}
