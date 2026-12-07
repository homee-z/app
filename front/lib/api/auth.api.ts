import { request } from "@/lib/api/api.client";
import { clearOfflineSession } from "@/lib/offline/offline-sync";
import type { User } from "@/types/user.types";

export interface AuthUser extends User {
  lastName?: string;
  email?: string;
  role?: string;
  householdId?: string | null;
  twoFactorEnabled?: boolean;
  googleLinked?: boolean;
  hasPassword?: boolean;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
}

export interface LoginResponse {
  message: string;
  user?: AuthUser;
  requiresTwoFactor?: boolean;
  tempToken?: string;
}

export interface RegisterResponse {
  message: string;
  requiresEmailVerification?: boolean;
  user?: AuthUser;
}

export interface MessageResponse {
  message: string;
}

export interface GenerateTwoFactorResponse {
  secret: string;
  qrCodeUrl: string;
}

export interface UserSessionView {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface SecurityAuditLogView {
  id: string;
  action: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export async function login(
  emailOrDto: string | LoginDto,
  maybePassword?: string,
): Promise<LoginResponse> {
  const body =
    typeof emailOrDto === "string"
      ? { email: emailOrDto, password: maybePassword }
      : emailOrDto;

  return request<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function logout(): Promise<{ message: string }> {
  try {
    return await request<{ message: string }>("/auth/logout", {
      method: "POST",
    });
  } finally {
    await clearOfflineSession().catch(() => undefined);
  }
}

export async function register(
  emailOrDto: string | RegisterDto,
  maybePassword?: string,
  maybeFirstName?: string,
  maybeLastName?: string,
): Promise<RegisterResponse> {
  const body =
    typeof emailOrDto === "string"
      ? {
          email: emailOrDto,
          password: maybePassword,
          firstName: maybeFirstName,
          lastName: maybeLastName,
        }
      : emailOrDto;

  return request<RegisterResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function authenticateTwoFactor(
  tempToken: string,
  code: string,
): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/2fa/authenticate", {
    method: "POST",
    body: JSON.stringify({ ...(tempToken ? { tempToken } : {}), code }),
  });
}

export async function generateTwoFactor(): Promise<GenerateTwoFactorResponse> {
  return request<GenerateTwoFactorResponse>("/auth/2fa/generate", {
    method: "POST",
  });
}

export async function enableTwoFactor(code: string): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/2fa/enable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function disableTwoFactor(
  code: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/2fa/disable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function requestMagicLink(
  email: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/magic-link/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function verifyMagicLink(
  token: string,
): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/magic-link/verify", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function verifyMagicLinkCode(
  email: string,
  code: string,
): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/magic-link/verify-code", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

export async function verifyEmail(token: string): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function resendVerification(
  email: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function forgotPassword(
  email: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export interface ResetPasswordResponse {
  message: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  twoFactorCode?: string;
}

export interface SetPasswordDto {
  newPassword: string;
  twoFactorCode?: string;
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export async function changePassword(
  dto: ChangePasswordDto,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}

export async function setPassword(
  dto: SetPasswordDto,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/set-password", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}

export async function getMe(): Promise<AuthUser> {
  return request<AuthUser>("/auth/me", {
    method: "GET",
  });
}

export async function refreshToken(): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/refresh", {
    method: "POST",
  });
}

export async function getSessions(): Promise<UserSessionView[]> {
  return request<UserSessionView[]>("/auth/sessions", {
    method: "GET",
  });
}

export async function revokeSession(
  sessionId: string,
): Promise<MessageResponse> {
  return request<MessageResponse>(`/auth/sessions/${sessionId}`, {
    method: "DELETE",
  });
}

export async function revokeAllOtherSessions(): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/sessions/other", {
    method: "DELETE",
  });
}

export async function getSecurityLogs(): Promise<SecurityAuditLogView[]> {
  return request<SecurityAuditLogView[]>("/auth/security-logs", {
    method: "GET",
  });
}

export async function startGoogleLink(): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/google/link-intent", {
    method: "POST",
  });
}

export async function unlinkGoogle(
  currentPassword: string,
): Promise<MessageResponse> {
  return request<MessageResponse>("/auth/google/unlink", {
    method: "POST",
    body: JSON.stringify({ currentPassword }),
  });
}

export const authApi = {
  login,
  logout,
  register,
  authenticateTwoFactor,
  generateTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  requestMagicLink,
  verifyMagicLink,
  verifyMagicLinkCode,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  setPassword,
  getMe,
  refreshToken,
  getSessions,
  revokeSession,
  revokeAllOtherSessions,
  getSecurityLogs,
  startGoogleLink,
  unlinkGoogle,
};
