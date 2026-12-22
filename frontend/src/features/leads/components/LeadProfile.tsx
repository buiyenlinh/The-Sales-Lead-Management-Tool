import { CalendarDays, Plus } from 'lucide-react';
import type { SalesLeadDetails } from '@/features/leads/types';
import {
  formatDate,
  getInitials,
  getStatusColorClass,
  getStatusLabel,
} from '@/features/leads/utils';
import LeadStatusActions from '@/features/leads/components/LeadStatusActions';
import { LeadContactMethods } from '@/features/leads/components/LeadInboxList';

type LeadProfileProps = {
  salesLead: SalesLeadDetails;
  onClosed: (salesLead: SalesLeadDetails) => void;
};

const LeadProfile = ({ salesLead, onClosed }: LeadProfileProps) => {
  return (
    <section className="border-b border-line px-[clamp(20px,3vw,38px)] pt-[26px] pb-[22px] max-[680px]:px-[17px] max-[680px]:pt-[21px] max-[680px]:pb-[18px]">
      <div className="flex items-center justify-between gap-[15px]">
        <div className="flex min-w-0 items-center gap-[14px] max-[680px]:gap-[11px]">
          <span className="grid size-[52px] shrink-0 place-items-center rounded-[15px_15px_15px_5px] bg-[#e7eee6] text-base font-bold text-[#385e4c] max-[680px]:size-[45px] max-[680px]:rounded-[13px_13px_13px_4px]">
            {getInitials(salesLead.customerName)}
          </span>
          <div>
            <p className="mb-[5px] text-[10px] font-bold tracking-[1.2px] text-[#7e8781]">
              LEAD PROFILE
            </p>
            <h2 className="mb-[7px] break-words font-display text-[23px] font-medium leading-[1.12] max-[680px]:text-xl">
              {salesLead.customerName}
            </h2>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusColorClass(salesLead.status)}`}
            >
              {getStatusLabel(salesLead.status)}
            </span>
          </div>
        </div>
        <LeadStatusActions salesLead={salesLead} onClosed={onClosed} />
      </div>

      <LeadContactMethods salesLead={salesLead} />

      <div className="flex items-start gap-3 rounded-md border border-[#ede8dc] bg-[#faf8f2] px-[15px] py-[13px] max-[680px]:flex-wrap max-[680px]:p-[11px]">
        <div className="grid size-[25px] shrink-0 place-items-center rounded-full bg-[#f2e9d8] text-[#a37131]">
          <Plus size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[9px] font-bold tracking-[.8px] text-[#8a795c]">
            WEBSITE ENQUIRY
          </span>
          <p className="mt-[5px] mb-0 break-words text-xs leading-[1.55] text-[#4a504a]">
            {salesLead.message || 'No message was included with this enquiry.'}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-[5px] pt-0.5 text-[10px] text-[#85877f] max-[680px]:ml-[37px] max-[680px]:self-end">
          <CalendarDays size={14} />
          {formatDate(salesLead.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>
    </section>
  );
};

export default LeadProfile;
