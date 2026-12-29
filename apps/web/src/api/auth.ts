import type { AuthResponse, MeResponse } from "@finapse/types";
import { apiBaseUrl, request } from "./client";

export const googleAuthUrl = `${apiBaseUrl}/auth/google`;

export const login = (email: string, password: string) =>
  request<AuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });

export const register = (email: string, password: string, fullName: string) =>
  request<AuthResponse>("/auth/register", {
    method: "POST",
    body: { email, password, fullName },
  });

export const me = () => request<MeResponse>("/auth/me");

export const logout = () => request("/auth/logout", { method: "POST" });

export const updateProfile = (fullName: string) =>
  request<MeResponse>("/auth/me", { method: "PUT", body: { fullName } });

export const changePassword = (currentPassword: string, newPassword: string) =>
  request("/auth/password", {
    method: "PUT",
    body: { currentPassword, newPassword },
  });

export const forgotPassword = (email: string) =>
  request("/auth/forgot-password", { method: "POST", body: { email } });

export const resetPassword = (token: string, newPassword: string) =>
  request("/auth/reset-password", {
    method: "POST",
    body: { token, newPassword },
  });

export const verifyEmail = (token: string) =>
  request("/auth/verify-email", { method: "POST", body: { token } });

/** `sent` is false when the email was already verified. */
export const resendVerification = () =>
  request<{ sent: boolean }>("/auth/resend-verification", { method: "POST" });

// Named deleteUserAccount (not deleteAccount) to avoid ambiguity with
// api/plaid.ts's deleteAccount, which deletes a single linked bank account.
export const deleteUserAccount = () =>
  request("/auth/me", { method: "DELETE" });
