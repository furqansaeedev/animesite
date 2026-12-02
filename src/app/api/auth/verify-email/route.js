import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import {
  firstIssue,
  resendVerificationSchema,
  verifyEmailSchema,
} from "@/lib/validation/auth";
import { guardRequest } from "@/lib/arcjet";
import {
  createToken,
  EMAIL_VERIFICATION_TTL_MS,
  hashToken,
} from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mailer";

export const POST = withRouteHandler(async (request) => {
  const blocked = await guardRequest(request, "token");
  if (blocked) {
    return blocked;
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Send a valid JSON body.", 400, "INVALID_BODY");
  }

  const tokenParsed = verifyEmailSchema.safeParse(body);

  if (tokenParsed.success) {
    const prisma = getPrisma();
    const tokenHash = hashToken(tokenParsed.data.token);
    const record = await prisma.verificationToken.findFirst({
      where: { token: tokenHash },
      select: { identifier: true, expires: true },
    });

    if (!record || record.expires.getTime() < Date.now()) {
      return jsonError(
        "This verification link is invalid or has expired.",
        400,
        "INVALID_TOKEN",
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: record.identifier },
      select: { id: true, emailVerified: true },
    });

    if (!user) {
      await prisma.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      });
      return jsonError(
        "This verification link is invalid or has expired.",
        400,
        "INVALID_TOKEN",
      );
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: user.emailVerified ?? new Date() },
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      }),
    ]);

    return jsonOk({ message: "Email verified. You can sign in now." });
  }

  const resendParsed = resendVerificationSchema.safeParse(body);

  if (!resendParsed.success) {
    return jsonError(
      firstIssue(tokenParsed.error),
      422,
      "VALIDATION_ERROR",
    );
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: resendParsed.data.email },
    select: { username: true, email: true, emailVerified: true },
  });

  if (user && !user.emailVerified) {
    const { raw, hash } = createToken();

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { identifier: user.email },
      }),
      prisma.verificationToken.create({
        data: {
          identifier: user.email,
          token: hash,
          expires: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
        },
      }),
    ]);

    await sendVerificationEmail({
      to: user.email,
      username: user.username,
      token: raw,
    });
  }

  return jsonOk({
    message:
      "If that account needs verification, a fresh link is on its way.",
  });
});
