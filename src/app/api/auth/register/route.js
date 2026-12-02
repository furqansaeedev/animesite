import bcrypt from "bcrypt";
import { getPrisma } from "@/lib/prisma";
import { jsonCreated, jsonError, withRouteHandler } from "@/lib/api-response";
import { firstIssue, registerSchema } from "@/lib/validation/auth";
import { guardRequest } from "@/lib/arcjet";
import {
  createToken,
  EMAIL_VERIFICATION_TTL_MS,
} from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mailer";

const BCRYPT_ROUNDS = 12;

export const POST = withRouteHandler(async (request) => {
  const blocked = await guardRequest(request, "register");
  if (blocked) {
    return blocked;
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Send a valid JSON body.", 400, "INVALID_BODY");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(firstIssue(parsed.error), 422, "VALIDATION_ERROR");
  }

  const { username, email, password } = parsed.data;
  const prisma = getPrisma();

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true },
  });

  if (existing) {
    return existing.email === email
      ? jsonError(
          "An account with this email already exists.",
          409,
          "EMAIL_TAKEN",
        )
      : jsonError("That username is already taken.", 409, "USERNAME_TAKEN");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const { raw, hash } = createToken();
  const expires = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);

  await prisma.$transaction([
    prisma.user.create({
      data: { name: username, username, email, passwordHash },
    }),
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({
      data: { identifier: email, token: hash, expires },
    }),
  ]);

  await sendVerificationEmail({ to: email, username, token: raw });

  return jsonCreated({
    message:
      "Account created. Check your inbox to verify your email before signing in.",
  });
});
