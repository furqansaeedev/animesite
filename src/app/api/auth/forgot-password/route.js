import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { firstIssue, forgotPasswordSchema } from "@/lib/validation/auth";
import { guardRequest } from "@/lib/arcjet";
import {
  createToken,
  PASSWORD_RESET_TTL_MS,
} from "@/lib/tokens";
import { sendPasswordResetEmail } from "@/lib/mailer";

export const POST = withRouteHandler(async (request) => {
  const blocked = await guardRequest(request, "password");
  if (blocked) {
    return blocked;
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Send a valid JSON body.", 400, "INVALID_BODY");
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(firstIssue(parsed.error), 422, "VALIDATION_ERROR");
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, username: true, email: true },
  });

  if (user) {
    const { raw, hash } = createToken();

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, usedAt: null },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hash,
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        },
      }),
    ]);

    await sendPasswordResetEmail({
      to: user.email,
      username: user.username,
      token: raw,
    });
  }

  return jsonOk({
    message:
      "If an account exists for that email, a password reset link is on its way.",
  });
});
