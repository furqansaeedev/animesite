import { createHash, randomBytes } from "node:crypto";

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

export function createToken() {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw) {
  return createHash("sha256").update(raw).digest("hex");
}

export function getAppUrl() {
  const configured = process.env.APP_URL || process.env.AUTH_URL;
  return (configured || "http://localhost:3000").replace(/\/+$/, "");
}
