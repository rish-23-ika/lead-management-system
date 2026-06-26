import { Resend } from "resend";

interface SendLeadEmailParams {
  to: string;
  name: string;
  requirement: string;
  leadId: string;
}

function getBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_BASE_URL is not configured");
  }
  return baseUrl.replace(/\/$/, "");
}

function buildEmailHtml(params: SendLeadEmailParams): string {
  const baseUrl = getBaseUrl();
  const { name, requirement, leadId } = params;

  const openPixelUrl = `${baseUrl}/api/track/open?id=${leadId}`;
  const clickUrl = `${baseUrl}/api/track/click?id=${leadId}&url=${encodeURIComponent("https://example.com")}`;

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Thanks for reaching out</title>
  </head>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 24px;">
    <h1 style="color: #111827; font-size: 24px;">Hi ${escapeHtml(name)},</h1>
    <p>Thank you for submitting your inquiry. We received your requirement:</p>
    <blockquote style="border-left: 4px solid #3b82f6; margin: 16px 0; padding: 12px 16px; background: #f3f4f6; border-radius: 4px;">
      ${escapeHtml(requirement)}
    </blockquote>
    <p>Our team will review your request and get back to you shortly.</p>
    <p>
      <a href="${clickUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600;">
        Learn more
      </a>
    </p>
    <p style="color: #6b7280; font-size: 14px; margin-top: 32px;">
      Best regards,<br />
      The Lead Management Team
    </p>
    <img src="${openPixelUrl}" width="1" height="1" alt="" style="display: block; border: 0;" />
  </body>
</html>
  `.trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendLeadEmail(params: SendLeadEmailParams): Promise<void> {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (resendApiKey) {
    const resend = new Resend(resendApiKey);
    const fromAddress =
      process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

    const { error } = await resend.emails.send({
      from: fromAddress,
      to: params.to,
      subject: `Thanks for your inquiry, ${params.name}!`,
      html: buildEmailHtml(params),
    });

    if (error) {
      throw new Error(`Resend failed: ${error.message}`);
    }

    return;
  }

  /*
   * ALTERNATIVE: Nodemailer + Gmail SMTP
   * Resend's free tier only allows sending to your verified email address.
   * To send to arbitrary lead emails during development, uncomment below and
   * install nodemailer: npm install nodemailer @types/nodemailer
   *
   * Required env vars: GMAIL_USER, GMAIL_APP_PASSWORD
   *
   * import nodemailer from "nodemailer";
   *
   * const gmailUser = process.env.GMAIL_USER;
   * const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
   *
   * if (!gmailUser || !gmailAppPassword) {
   *   throw new Error("No email provider configured. Set RESEND_API_KEY or GMAIL_USER + GMAIL_APP_PASSWORD.");
   * }
   *
   * const transporter = nodemailer.createTransport({
   *   service: "gmail",
   *   auth: {
   *     user: gmailUser,
   *     pass: gmailAppPassword,
   *   },
   * });
   *
   * await transporter.sendMail({
   *   from: gmailUser,
   *   to: params.to,
   *   subject: `Thanks for your inquiry, ${params.name}!`,
   *   html: buildEmailHtml(params),
   * });
   */

  throw new Error(
    "No email provider configured. Set RESEND_API_KEY (or uncomment the Nodemailer alternative in lib/email.ts)."
  );
}
