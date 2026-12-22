import { useEffect, type FormEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/app/AppLayout';
import { useAbortController } from '@/lib/useAbortController';
import {
  InboxPagination,
  InboxResults,
  InboxToolbar,
} from '@/features/leads/components/InboxSections';
import { salesLeadStore } from '@/features/leads/store/salesLeadStore';

const InboxPage = observer(() => {
  const { setApiConnectionState } = useOutletContext<AppOutletContext>();
  const createAbortController = useAbortController();
  const { customerName, page, refreshVersion, status } = salesLeadStore;

  useEffect(() => {
    const controller = createAbortController();
    void salesLeadStore.loadSalesLeads(controller.signal, setApiConnectionState);
    return () => controller.abort();
  }, [createAbortController, customerName, page, refreshVersion, setApiConnectionState, status]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    salesLeadStore.applyCustomerSearch(salesLeadStore.searchTerm);
  };

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-66px)] max-w-[1440px] flex-col px-[clamp(20px,5vw,76px)] pt-[41px] pb-[25px] max-[850px]:pt-[30px] max-[680px]:min-h-[calc(100dvh-58px)] max-[680px]:px-[14px] max-[680px]:pt-[25px] max-[680px]:pb-[18px]">
      <section className="flex shrink-0 items-end justify-between px-0.5 pb-[25px] max-[680px]:pb-[17px]">
        <div>
          <p className="mb-[7px] text-[10px] font-bold tracking-[1.2px] text-[#7e8781]">
            DEALERSHIP / DEMAND
          </p>
          <h1 className="m-0 font-display text-[34px] font-medium leading-[1.15] text-[#202725] max-[680px]:text-[29px]">
            Leads inbox
          </h1>
          <p className="mt-2 mb-0 text-[13px] text-[#747d77] max-[680px]:max-w-[230px] max-[680px]:text-[11px] max-[680px]:leading-[1.5]">
            Every enquiry, ready for a thoughtful follow-up.
          </p>
        </div>
        <div className="flex items-baseline gap-2 pb-[3px]" aria-live="polite">
          <span className="font-display text-[27px] text-green">{salesLeadStore.totalCount}</span>
          <span className="text-xs text-[#79817b] max-[680px]:hidden">
            {salesLeadStore.hasActiveFilters ? 'matching leads' : 'total leads'}
          </span>
        </div>
      </section>

      <section
        className="flex min-w-0 flex-1 flex-col rounded-[9px] border border-[#e1e4dc] bg-paper shadow-[0_12px_35px_rgba(34,49,40,.045)]"
        aria-label="Leads inbox"
      >
        <InboxToolbar onSearchSubmit={handleSearchSubmit} />
        <InboxResults />
        <InboxPagination />
      </section>
      <footer className="flex shrink-0 justify-between px-0.5 pt-[15px] text-[10px] text-[#9aa19a] max-[680px]:text-[9px]">
        <span className="font-bold tracking-[1px]">LEADS DESK</span>
        <span>Sales follow-up, made clearer.</span>
      </footer>
    </main>
  );
});

export default InboxPage;
