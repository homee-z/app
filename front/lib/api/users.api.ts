import { request } from "@/lib/api/api.client";
import { NotificationPreferences, UserProfile, UpdateProfileInput } from "@/types/user.types";

export const getProfile = () => request<UserProfile>('/users/me');

export const updateProfile = (input: UpdateProfileInput) =>
    request<UserProfile>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(input),
    });

export const deleteAccount = (currentPassword: string) =>
    request<unknown>('/users/me', {
        method: 'DELETE',
        body: JSON.stringify({ currentPassword }),
    });

export const uploadAvatar = (file: File) => {
    const body = new FormData();
    body.append('avatar', file);
    return request<UserProfile>('/users/me/avatar', { method: 'POST', body });
};

export const deleteAvatar = () =>
    request<UserProfile>('/users/me/avatar', { method: 'DELETE' });

export const getNotificationPreferences = () =>
    request<NotificationPreferences>('/users/me/notifications');

export const updateNotificationPreferences = (changes: Partial<NotificationPreferences>) =>
    request<NotificationPreferences>('/users/me/notifications', {
        method: 'PATCH',
        body: JSON.stringify(changes),
    });