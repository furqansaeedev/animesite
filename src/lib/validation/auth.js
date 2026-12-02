import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .email("Enter a valid email address.");

const identifierField = z
  .string()
  .trim()
  .min(3, "Enter your email or username.")
  .max(254, "That identifier is too long.");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const loginSchema = z.object({
  identifier: identifierField,
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(72, "Use at most 72 characters."),
});

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Use at least 3 characters.")
      .max(24, "Use at most 24 characters.")
      .regex(
        /^[a-zA-Z0-9_]+$/,
        "Use letters, numbers and underscores only.",
      )
      .transform((value) => value.toLowerCase()),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your password."),
    acceptTerms: z.literal(true, {
      message: "You must accept the terms to continue.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, "This reset link is invalid."),
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(20, "This verification link is invalid."),
});

export const resendVerificationSchema = z.object({
  email: emailField,
});

export function firstIssue(error, fallback = "Please check your details and try again.") {
  return error?.issues?.[0]?.message ?? fallback;
}
