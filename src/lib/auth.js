import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcrypt";
import authConfig from "@/lib/auth.config";
import { getPrisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/auth";
import { checkRequest } from "@/lib/arcjet";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

class AccountDisabledError extends CredentialsSignin {
  code = "account_disabled";
}

class ArcjetBlockedError extends CredentialsSignin {
  code = "rate_limited";
}

function rejectCredentials() {
  throw new CredentialsSignin();
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(getPrisma()),
  providers: [
    Credentials({
      name: "Email or username",
      credentials: {
        identifier: { label: "Email or username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const gate = await checkRequest(request, "login");
        if (!gate.allowed) {
          throw new ArcjetBlockedError();
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          rejectCredentials();
        }

        const identifier = parsed.data.identifier.toLowerCase();
        const prisma = getPrisma();
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: identifier }, { username: identifier }],
          },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            image: true,
            role: true,
            passwordHash: true,
            emailVerified: true,
            isActive: true,
            sessionVersion: true,
          },
        });

        if (!user?.passwordHash) {
          rejectCredentials();
        }

        const passwordMatches = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!passwordMatches) {
          rejectCredentials();
        }

        if (!user.emailVerified) {
          throw new EmailNotVerifiedError();
        }

        if (!user.isActive) {
          throw new AccountDisabledError();
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          username: user.username,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
});
