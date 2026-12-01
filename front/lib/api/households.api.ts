import { request } from "@/lib/api/api.client"
import { Household, HouseholdMember, HouseholdRole } from "@/types/household-types";



const base = (id: string) => `/households/${id}`;

export const listMyHouseholds = () => request<Household[]>('/households/me');

export const createHousehold = (name: string) =>
  request<Household>('/households', { method: 'POST', body: JSON.stringify({ name }) });

export const joinHousehold = (code: string) =>
  request<Household>('/households/join', { method: 'POST', body: JSON.stringify({ code }) });

export const renameHousehold = (id: string, name: string) =>
  request<Household>(base(id), { method: 'PATCH', body: JSON.stringify({ name }) });

export const deleteHousehold = (id: string) => request<null>(base(id), { method: 'DELETE' });

export const setDefaultHousehold = (id: string) =>
  request<null>(`${base(id)}/default`, { method: 'PUT' });

export const listMembers = (id: string) => request<HouseholdMember[]>(`${base(id)}/members`);

export const approveMember = (id: string, userId: string) =>
  request<null>(`${base(id)}/members/${userId}/approve`, { method: 'POST' });

export const rejectMember = (id: string, userId: string) =>
  request<null>(`${base(id)}/members/${userId}/request`, { method: 'DELETE' });

export const updateMemberRole = (id: string, userId: string, role: HouseholdRole) =>
  request<HouseholdMember>(`${base(id)}/members/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });

export const removeMember = (id: string, userId: string) =>
  request<null>(`${base(id)}/members/${userId}`, { method: 'DELETE' });

export const regenerateCode = (id: string) =>
  request<{ code: string }>(`${base(id)}/code/regenerate`, { method: 'POST' });
