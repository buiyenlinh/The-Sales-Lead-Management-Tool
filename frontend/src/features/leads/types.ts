export type LeadStatus = 'New' | 'InProgress' | 'Closed';
export type ActivityType = 'Call' | 'Email' | 'Note';
export type ApiConnectionState = 'connecting' | 'connected' | 'offline';

export type SalesLeadListItem = {
  id: string;
  customerName: string;
  email: string | null;
  phone: string | null;
  status: LeadStatus;
  createdAt: string;
  rowVersion: string;
};

export type SalesLeadActivity = {
  id: string;
  salesLeadId: string;
  type: ActivityType;
  description: string;
  createdAt: string;
  createdBy: string | null;
  rowVersion: string;
};

export type SalesLeadDetails = SalesLeadListItem & {
  message: string | null;
  activities: SalesLeadActivity[];
};

export type SalesLeadPage = {
  items: SalesLeadListItem[];
  page: number;
  pageSize: number;
  totalCount: number;
};
