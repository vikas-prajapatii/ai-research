import { z } from "zod";
const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());
export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Enter your full name.")
      .max(120, "Use no more than 120 characters."),
    email,
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .max(72, "Use no more than 72 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Your passwords do not match.",
  });
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
export const forgotPasswordSchema = z.object({
  email,
});
export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(10, "Use at least 10 characters.")
      .max(72, "Use no more than 72 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Your passwords do not match.",
  });
export const verifyOtpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});
export function getAuthError(error) {
  if (error?.status === "FETCH_ERROR")
    return "We couldn’t connect. Check your connection and make sure the research server is running.";
  if (error?.status === "TIMEOUT_ERROR")
    return "The request took too long. Please try again.";
  if (error?.status === 429)
    return "Too many attempts. Please wait a moment and try again.";
  return (
    error?.data?.error?.message ||
    "We couldn’t complete your request. Please try again."
  );
}
export function getAuthFieldErrors(error) {
  const apiError = error?.data?.error;
  if (apiError?.field) return { [apiError.field]: apiError.message };
  return apiError?.code === "VALIDATION_FAILED" ? apiError.details || {} : {};
}
