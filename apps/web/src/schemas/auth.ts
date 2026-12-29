import { z } from "zod";

const email = z.email("Please enter a valid email");
const password = z.string().min(8, "Password must be at least 8 characters");
const fullName = z.string().trim().min(1, "Name must not be blank").max(100);

export const loginSchema = z.object({ email, password });

export const signupSchema = z.object({ fullName, email, password });

export const forgotPasswordSchema = z.object({ email });

export const profileSchema = z.object({ fullName });

const newPasswordFields = {
  newPassword: password,
  confirmPassword: z.string(),
};

const passwordsMatch = (values: {
  newPassword: string;
  confirmPassword: string;
}) => values.newPassword === values.confirmPassword;

const mismatch = { path: ["confirmPassword"], error: "Passwords don't match" };

export const resetPasswordSchema = z
  .object(newPasswordFields)
  .refine(passwordsMatch, mismatch);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    ...newPasswordFields,
  })
  .refine(passwordsMatch, mismatch);
