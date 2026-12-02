import bcrypt from "bcrypt";
import { getPrisma } from "@/lib/prisma";
import { jsonError, jsonOk, withRouteHandler } from "@/lib/api-response";
import { firstIssue, resetPasswordSchema } from "@/lib/validation/auth";
import { guardRequest } from "@/lib/arcjet";
import { hashToken } from "@/lib/tokens";

const BCRYPT_ROUNDS = 12;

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

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(firstIssue(parsed.error), 422, "VALIDATION_ERROR");
  }

  const prisma = getPrisma();
  const tokenHash = hashToken(parsed.data.token);
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (
    !resetToken ||
    resetToken.usedAt ||
    resetToken.expiresAt.getTime() < Date.now()
  ) {
    return jsonError(
      "This reset link is invalid or has expired. Request a new one.",
      400,
      "INVALID_TOKEN",
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);

  const claimed = await prisma.$transaction(async (tx) => {
    const claim = await tx.passwordResetToken.updateMany({
      where: { id: resetToken.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claim.count !== 1) return false;

    await tx.user.update({
      where: { id: resetToken.userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });
    await tx.passwordResetToken.deleteMany({
      where: { userId: resetToken.userId, usedAt: null },
    });
    return true;
  });

  if (!claimed) {
    return jsonError(
      "This reset link is invalid or has expired. Request a new one.",
      400,
      "INVALID_TOKEN",
    );
  }

  return jsonOk({
    message: "Password updated. Sign in with your new password.",
  });
});
