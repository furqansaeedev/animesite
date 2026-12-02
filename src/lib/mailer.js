import nodemailer from "nodemailer";
import { getAppUrl } from "@/lib/tokens";

let cachedTransport = null;
let warnedMissingConfig = false;

function readConfig() {
  const host = process.env.BREVO_SMTP_HOST?.trim();
  const user = process.env.BREVO_SMTP_USER?.trim();
  const pass = process.env.BREVO_SMTP_KEY?.trim();

  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(process.env.BREVO_SMTP_PORT || 587);
  const fromEmail = process.env.BREVO_FROM_EMAIL?.trim();
  const fromName = process.env.BREVO_FROM_NAME?.trim();
  const from = fromEmail
    ? fromName
      ? `"${fromName.replaceAll('"', "")}" <${fromEmail}>`
      : fromEmail
    : `AIME <${user}>`;

  return { host, port, user, pass, from };
}

export function isMailConfigured() {
  return Boolean(readConfig());
}

function getTransport(config) {
  if (!cachedTransport) {
    cachedTransport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      requireTLS: config.port !== 465,
      auth: { user: config.user, pass: config.pass },
    });
  }
  return cachedTransport;
}

async function sendMail({ to, subject, text, html }) {
  const config = readConfig();

  if (!config) {
    if (!warnedMissingConfig) {
      warnedMissingConfig = true;
      console.warn(
        "[mail] BREVO_SMTP_* is not configured; transactional emails are skipped.",
      );
    }
    return { delivered: false, reason: "not_configured" };
  }

  try {
    await getTransport(config).sendMail({
      from: config.from,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true };
  } catch (error) {
    console.error(
      "[mail] delivery failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { delivered: false, reason: "delivery_failed" };
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function layout({ heading, body, actionLabel, actionUrl, footnote }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#030509;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#030509;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#0a1220;border:1px solid rgba(212,175,55,0.25);border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px 0;">
                <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:18px;letter-spacing:0.32em;color:#d4af37;">AIME</p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 0;">
                <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.3;color:#f5f2e9;">${heading}</h1>
                <p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#a7b1c5;">${body}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 0;">
                <a href="${actionUrl}" style="display:inline-block;padding:12px 26px;border-radius:999px;background:#d4af37;color:#030509;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;">${actionLabel}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 0;">
                <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#71809a;">${footnote}</p>
                <p style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#71809a;word-break:break-all;">${actionUrl}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 32px;">
                <div style="height:1px;background:linear-gradient(to right,transparent,rgba(212,175,55,0.35),transparent);"></div>
                <p style="margin:16px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#71809a;">AIME · Anime, curated cinematically</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendVerificationEmail({ to, username, token }) {
  const url = `${getAppUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const name = username ? escapeHtml(username) : "there";

  return sendMail({
    to,
    subject: "Verify your AIME email address",
    text: `Hi ${username || "there"},\n\nConfirm your email address to activate your AIME account:\n${url}\n\nThis link expires in 24 hours. If you did not create an AIME account, you can ignore this email.`,
    html: layout({
      heading: `Welcome to AIME, ${name}.`,
      body: "Confirm your email address to activate your account. This link expires in 24 hours.",
      actionLabel: "Verify email",
      actionUrl: url,
      footnote:
        "If you did not create an AIME account, you can ignore this email.",
    }),
  });
}

export async function sendPasswordResetEmail({ to, username, token }) {
  const url = `${getAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const name = username ? escapeHtml(username) : "there";

  return sendMail({
    to,
    subject: "Reset your AIME password",
    text: `Hi ${username || "there"},\n\nReset your AIME password here:\n${url}\n\nThis link expires in 1 hour. If you did not request a reset, you can ignore this email.`,
    html: layout({
      heading: `Reset your password, ${name}.`,
      body: "Use the button below to choose a new password. This link expires in 1 hour.",
      actionLabel: "Reset password",
      actionUrl: url,
      footnote:
        "If you did not request a password reset, you can ignore this email. Your password will not change.",
    }),
  });
}
