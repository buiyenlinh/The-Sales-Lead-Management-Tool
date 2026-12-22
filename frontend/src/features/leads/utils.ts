import type { LeadStatus } from '@/features/leads/types';

export const formatDate = (
  value: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, options).format(date);
};

export const getInitials = (name: string) => {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};

export const getStatusLabel = (status: LeadStatus) => {
  return status === 'InProgress' ? 'In progress' : status;
};

const statusColorClasses: Record<LeadStatus, string> = {
  New: 'bg-green-soft text-green',
  InProgress: 'bg-[#fbf2df] text-[#9a6a20]',
  Closed: 'bg-[#edf0ed] text-[#747c76]',
};

export const getStatusColorClass = (status: LeadStatus) => {
  return statusColorClasses[status];
};
