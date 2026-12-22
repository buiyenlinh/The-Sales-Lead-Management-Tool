import { observer } from 'mobx-react-lite';
import { ArrowLeft, ArrowRight, CircleAlert, Mail, RefreshCw, Search } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { LeadInboxList } from '@/features/leads/components/LeadInboxList';
import { salesLeadStore } from '@/features/leads/store/salesLeadStore';
import type { LeadStatus } from '@/features/leads/types';

type StatusFilterOption = { value: LeadStatus; label: string };
type InboxToolbarProps = { onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void };

const statusOptions: StatusFilterOption[] = [
  { value: 'New', label: 'New' },
  { value: 'InProgress', label: 'In progress' },
  { value: 'Closed', label: 'Closed' },
];

export const InboxToolbar = observer(({ onSearchSubmit }: InboxToolbarProps) => {
  const handleSearchTermChange = (event: ChangeEvent<HTMLInputElement>) => {
    salesLeadStore.setSearchTerm(event.target.value);
  };

  const handleStatusChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextStatus =
      statusOptions.find((option) => option.value === event.target.value)?.value ?? '';
    salesLeadStore.setStatus(nextStatus);
  };

  const handleClearFilters = () => salesLeadStore.clearFilters();
  const handleRefresh = () => salesLeadStore.refresh();

  return (
    <>
      <div className="flex h-[78px] shrink-0 items-center justify-between border-b border-line px-[19px]">
        <div>
          <h2 className="mb-1 text-sm font-bold">Incoming leads</h2>
          <p className="m-0 text-[11px] text-muted">Newest enquiries first</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label="Refresh leads inbox"
          onClick={handleRefresh}
        >
          <RefreshCw size={17} />
        </Button>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line px-[19px] py-3 max-[520px]:px-[14px]">
        <form
          className="flex min-w-[220px] flex-1 gap-2 max-[520px]:min-w-full"
          onSubmit={onSearchSubmit}
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search customer name</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#909890]"
              size={15}
              aria-hidden="true"
            />
            <input
              className="h-9 w-full rounded-[5px] border border-line bg-white py-2 pr-3 pl-9 text-xs text-ink outline-none placeholder:text-[#a3aaa4] focus:border-green"
              type="search"
              aria-label="Search customer name"
              placeholder="Search customer name"
              value={salesLeadStore.searchTerm}
              onChange={handleSearchTermChange}
            />
          </label>
          <Button
            className="h-9 gap-1.5"
            size="sm"
            type="submit"
            aria-label="Search leads"
            disabled={!salesLeadStore.searchTerm.trim()}
          >
            <Search size={14} />
            Search
          </Button>
        </form>
        <label className="flex items-center gap-2 text-[10px] font-semibold text-[#737d75]">
          <span>Status</span>
          <select
            className="h-9 min-w-[130px] rounded-[5px] border border-line bg-white px-2.5 text-xs text-ink outline-none focus:border-green"
            aria-label="Filter by status"
            value={salesLeadStore.status}
            onChange={handleStatusChange}
          >
            <option value="">All statuses</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {salesLeadStore.hasClearableFilters && (
          <Button variant="ghost" size="sm" type="button" onClick={handleClearFilters}>
            Clear filters
          </Button>
        )}
      </div>
    </>
  );
});

export const InboxResults = observer(() => {
  const { salesLeads, isLoading, error, hasActiveFilters } = salesLeadStore;
  const handleRetry = () => salesLeadStore.refresh();

  if (isLoading) {
    return (
      <div
        className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 p-6 text-center text-xs text-[#758078]"
        role="status"
      >
        Loading leads<span className="animate-pulse">...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 p-6 text-center text-xs text-[#a64e37]"
        role="alert"
      >
        <CircleAlert size={20} />
        <p className="m-0 max-w-[235px] leading-relaxed">{error}</p>
        <Button variant="ghost" size="sm" type="button" onClick={handleRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (salesLeads.length === 0 && hasActiveFilters) {
    return (
      <div className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 p-6 text-center text-xs text-[#758078]">
        <strong className="text-[13px] text-[#39443d]">No matching leads</strong>
        <p className="m-0 max-w-[235px] leading-relaxed text-[#838b85]">
          Try another customer name or status.
        </p>
      </div>
    );
  }

  if (salesLeads.length === 0) {
    return (
      <div className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 p-6 text-center text-xs text-[#758078]">
        <span className="grid size-[39px] place-items-center rounded-full bg-green-soft text-green">
          <Mail size={20} />
        </span>
        <strong className="text-[13px] text-[#39443d]">No leads yet</strong>
        <p className="m-0 max-w-[235px] leading-relaxed text-[#838b85]">
          New website enquiries will appear here.
        </p>
      </div>
    );
  }

  return <LeadInboxList salesLeads={salesLeads} />;
});

export const InboxPagination = observer(() => {
  const { page, pageCount, startIndex, endIndex, totalCount, isLoading } = salesLeadStore;
  const handlePreviousPage = () => salesLeadStore.setPage(page - 1);
  const handleNextPage = () => salesLeadStore.setPage(page + 1);

  return (
    <div className="mt-auto flex min-h-[57px] shrink-0 items-center justify-between border-t border-line px-4 text-[11px] text-[#626d65] max-[680px]:min-h-[51px]">
      <span>
        {startIndex}–{endIndex} <span className="text-[#929991]">of {totalCount}</span>
      </span>
      <div className="flex items-center gap-[9px]">
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label="Previous page"
          disabled={page <= 1 || isLoading}
          onClick={handlePreviousPage}
        >
          <ArrowLeft size={16} />
        </Button>
        <span className="min-w-[38px] text-center text-[10px] text-[#778078]">
          {page} / {pageCount}
        </span>
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label="Next page"
          disabled={page >= pageCount || isLoading}
          onClick={handleNextPage}
        >
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
});
