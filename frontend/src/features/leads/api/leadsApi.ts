import axios from 'axios';
import apiClient from '@/lib/apiClient';
import type {
  ActivityType,
  LeadStatus,
  SalesLeadActivity,
  SalesLeadDetails,
  SalesLeadPage,
} from '@/features/leads/types';

export type SalesLeadFilters = {
  status?: LeadStatus;
  customerName?: string;
};

export const getSalesLeads = async (
  page: number,
  pageSize: number,
  signal?: AbortSignal,
  filters?: SalesLeadFilters,
) => {
  const response = await apiClient.get<SalesLeadPage>('/sales-leads', {
    params: { page, pageSize, ...filters },
    signal,
  });
  return response.data;
};

export const getSalesLead = async (id: string, signal?: AbortSignal) => {
  const response = await apiClient.get<SalesLeadDetails>(`/sales-leads/${encodeURIComponent(id)}`, {
    signal,
  });
  return response.data;
};

export const createActivity = async (
  salesLeadId: string,
  type: ActivityType,
  description: string,
  salesLeadRowVersion: string,
) => {
  const response = await apiClient.post<SalesLeadActivity>(
    `/sales-leads/${encodeURIComponent(salesLeadId)}/activities`,
    { type, description, salesLeadRowVersion },
  );
  return response.data;
};

export const updateActivity = async (
  salesLeadId: string,
  activityId: string,
  type: ActivityType,
  description: string,
  rowVersion: string,
) => {
  const response = await apiClient.put<SalesLeadActivity>(
    `/sales-leads/${encodeURIComponent(salesLeadId)}/activities/${encodeURIComponent(activityId)}`,
    { type, description, rowVersion },
  );
  return response.data;
};

export const closeSalesLead = async (id: string, rowVersion: string) => {
  const response = await apiClient.patch<SalesLeadDetails>(
    `/sales-leads/${encodeURIComponent(id)}/status`,
    { status: 'Closed', rowVersion },
  );
  return response.data;
};

export const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ detail?: string; title?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.title || fallback;
  }

  return fallback;
};
