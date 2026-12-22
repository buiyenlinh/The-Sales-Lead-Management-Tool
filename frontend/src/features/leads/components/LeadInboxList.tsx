import { CalendarDays, Mail, Phone } from 'lucide-react';
import { Link, useMatch } from 'react-router-dom';
import type { SalesLeadListItem } from '@/features/leads/types';
import {
  formatDate,
  getInitials,
  getStatusColorClass,
  getStatusLabel,
} from '@/features/leads/utils';

type LeadInboxListProps = { salesLeads: SalesLeadListItem[] };

export const LeadInboxList = ({ salesLeads }: LeadInboxListProps) => {
  const detailMatch = useMatch('/leads/:leadId');

  return (
    <div className="flex-1" role="region" aria-label="Leads">
      {salesLeads.map((salesLead) => (
        <Link
          className={`relative flex min-h-[74px] items-center gap-[11px] border-b border-[#eff0ec] bg-transparent px-[17px] py-3 text-left transition-colors hover:bg-[#f8f9f5] max-[680px]:min-h-[65px] max-[680px]:px-[14px] max-[680px]:py-2.5 ${
            detailMatch?.params.leadId === salesLead.id
              ? "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-green before:content-[''] bg-[#f0f5f0]"
              : ''
          }`}
          key={salesLead.id}
          to={`/leads/${encodeURIComponent(salesLead.id)}`}
          aria-current={detailMatch?.params.leadId === salesLead.id ? 'page' : undefined}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e7eee6] text-[11px] font-bold text-[#385e4c]">
            {getInitials(salesLead.customerName)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-xs font-bold text-[#303733]">
                {salesLead.customerName}
              </strong>
              <time className="shrink-0 text-[10px] text-[#8a928c]" dateTime={salesLead.createdAt}>
                {formatDate(salesLead.createdAt)}
              </time>
            </span>
            <span className="mt-1.5 flex items-center justify-between gap-2">
              <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[10px] text-[#7f8781]">
                {salesLead.email || salesLead.phone || 'Contact details unavailable'}
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusColorClass(salesLead.status)}`}
              >
                {getStatusLabel(salesLead.status)}
              </span>
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
};

export const LeadContactMethods = ({ salesLead }: { salesLead: SalesLeadListItem }) => {
  return (
    <div className="my-[22px] ml-[66px] flex flex-wrap items-center gap-[13px] max-[850px]:ml-0 max-[680px]:my-[18px] max-[680px]:mb-[15px] max-[680px]:gap-[11px]">
      {salesLead.email ? (
        <a
          className="inline-flex min-w-0 items-center gap-[7px] text-[11px] text-[#65756a] hover:text-green hover:underline hover:underline-offset-[3px] max-[680px]:text-[10px]"
          href={`mailto:${salesLead.email}`}
        >
          <Mail size={15} />
          <span className="break-all">{salesLead.email}</span>
        </a>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-[7px] text-[11px] text-[#a1a7a1] max-[680px]:text-[10px]">
          <Mail size={15} />
          No email
        </span>
      )}
      <span className="h-[15px] w-px bg-[#e3e6df]" />
      {salesLead.phone ? (
        <a
          className="inline-flex min-w-0 items-center gap-[7px] text-[11px] text-[#65756a] hover:text-green hover:underline hover:underline-offset-[3px] max-[680px]:text-[10px]"
          href={`tel:${salesLead.phone}`}
        >
          <Phone size={15} />
          <span className="break-all">{salesLead.phone}</span>
        </a>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-[7px] text-[11px] text-[#a1a7a1] max-[680px]:text-[10px]">
          <Phone size={15} />
          No phone
        </span>
      )}
      <span className="h-[15px] w-px bg-[#e3e6df]" />
      <span className="inline-flex min-w-0 items-center gap-[7px] text-[11px] text-[#a1a7a1] max-[680px]:text-[10px]">
        <CalendarDays size={15} />
        Added {formatDate(salesLead.createdAt)}
      </span>
    </div>
  );
};

export default LeadInboxList;
