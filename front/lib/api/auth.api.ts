import { request } from "@/lib/api/api.client";
import type { User } from "@/types/user.types";

export interface AuthUser extends User {
  lastName?: string;
  email?: string;
  role?: string;
  householdId?: string | null;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
}

export interface LoginResponse {
  message: string;
  user?: AuthUser;
}

export interface RegisterResponse {
  message: string;
  user?: AuthUser;
}

export interface MessageResponse {
  message: string;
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
  return request<{ message: string }>("/auth/logout", {
    method: "POST",
  });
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

export const authApi = {
  login,
  logout,
  register,
  getMe,
  refreshToken,
  getSessions,
  revokeSession,
  revokeAllOtherSessions,
  getSecurityLogs,
};
