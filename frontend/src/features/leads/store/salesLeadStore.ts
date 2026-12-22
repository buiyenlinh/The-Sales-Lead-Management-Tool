import { makeAutoObservable, runInAction } from 'mobx';
import { getErrorMessage, getSalesLead, getSalesLeads } from '@/features/leads/api/leadsApi';
import { pageSize } from '@/features/leads/constants';
import type {
  ApiConnectionState,
  LeadStatus,
  SalesLeadActivity,
  SalesLeadDetails,
  SalesLeadListItem,
} from '@/features/leads/types';

type ApiConnectionUpdater = (state: ApiConnectionState) => void;

class SalesLeadStore {
  salesLeads: SalesLeadListItem[] = [];
  totalCount = 0;
  page = 1;
  searchTerm = '';
  customerName = '';
  status: LeadStatus | '' = '';
  refreshVersion = 0;
  isLoading = true;
  error: string | null = null;
  salesLeadDetails: SalesLeadDetails | null = null;
  isDetailsLoading = true;
  detailsError: string | null = null;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get pageCount() {
    return Math.max(1, Math.ceil(this.totalCount / pageSize));
  }

  get hasActiveFilters() {
    return Boolean(this.status || this.customerName);
  }

  get hasClearableFilters() {
    return this.hasActiveFilters || Boolean(this.searchTerm.trim());
  }

  get startIndex() {
    return this.totalCount === 0 ? 0 : (this.page - 1) * pageSize + 1;
  }

  get endIndex() {
    return Math.min(this.page * pageSize, this.totalCount);
  }

  loadSalesLeads = async (signal: AbortSignal, updateConnectionState: ApiConnectionUpdater) => {
    this.isLoading = true;
    this.error = null;
    updateConnectionState('connecting');

    try {
      const filters = {
        ...(this.status ? { status: this.status } : {}),
        ...(this.customerName ? { customerName: this.customerName } : {}),
      };
      const result = Object.keys(filters).length
        ? await getSalesLeads(this.page, pageSize, signal, filters)
        : await getSalesLeads(this.page, pageSize, signal);
      if (signal.aborted) return;

      runInAction(() => {
        this.salesLeads = result.items;
        this.totalCount = result.totalCount;
      });
      updateConnectionState('connected');
    } catch (requestError: unknown) {
      if (signal.aborted) return;

      runInAction(() => {
        this.error = getErrorMessage(
          requestError,
          'Could not load the leads inbox. Check that the API is running.',
        );
      });
      updateConnectionState('offline');
    } finally {
      if (!signal.aborted)
        runInAction(() => {
          this.isLoading = false;
        });
    }
  };

  loadSalesLead = async (
    salesLeadId: string,
    signal: AbortSignal,
    updateConnectionState: ApiConnectionUpdater,
  ) => {
    this.salesLeadDetails = null;
    this.detailsError = null;
    this.isDetailsLoading = true;
    updateConnectionState('connecting');

    try {
      const result = await getSalesLead(salesLeadId, signal);
      if (signal.aborted) return;

      runInAction(() => {
        this.salesLeadDetails = result;
      });
      updateConnectionState('connected');
    } catch (requestError: unknown) {
      if (signal.aborted) return;

      runInAction(() => {
        this.detailsError = getErrorMessage(
          requestError,
          'Could not load this lead. Please try again.',
        );
      });
      updateConnectionState('offline');
    } finally {
      if (!signal.aborted)
        runInAction(() => {
          this.isDetailsLoading = false;
        });
    }
  };

  setSearchTerm = (searchTerm: string) => {
    this.searchTerm = searchTerm;
  };

  applyCustomerSearch = (customerName: string) => {
    this.customerName = customerName.trim();
    this.page = 1;
  };

  setStatus = (status: LeadStatus | '') => {
    this.status = status;
    this.page = 1;
  };

  setPage = (page: number) => {
    this.page = Math.max(1, page);
  };

  refresh = () => {
    this.refreshVersion += 1;
  };

  clearFilters = () => {
    this.searchTerm = '';
    this.customerName = '';
    this.status = '';
    this.page = 1;
  };

  setSalesLeadDetails = (salesLeadDetails: SalesLeadDetails) => {
    this.salesLeadDetails = salesLeadDetails;
  };

  updateActivity = (activity: SalesLeadActivity) => {
    if (!this.salesLeadDetails) return;

    this.salesLeadDetails = {
      ...this.salesLeadDetails,
      activities: this.salesLeadDetails.activities.map((item) =>
        item.id === activity.id ? activity : item,
      ),
    };
  };

  addActivity = (activity: SalesLeadActivity) => {
    if (!this.salesLeadDetails) return;

    this.salesLeadDetails = {
      ...this.salesLeadDetails,
      status: 'InProgress',
      activities: [...this.salesLeadDetails.activities, activity],
    };
  };

  refreshSalesLead = async (salesLeadId: string) => {
    try {
      const refreshed = await getSalesLead(salesLeadId);
      runInAction(() => {
        if (this.salesLeadDetails?.id !== salesLeadId) return;
        this.salesLeadDetails = {
          ...refreshed,
          status: this.salesLeadDetails.status === 'Closed' ? 'Closed' : 'InProgress',
          activities: refreshed.activities.length
            ? refreshed.activities
            : this.salesLeadDetails.activities,
        };
      });
    } catch {
      // The local update already preserves the successful mutation.
    }
  };

  reset = () => {
    this.salesLeads = [];
    this.totalCount = 0;
    this.page = 1;
    this.searchTerm = '';
    this.customerName = '';
    this.status = '';
    this.refreshVersion = 0;
    this.isLoading = true;
    this.error = null;
    this.salesLeadDetails = null;
    this.isDetailsLoading = true;
    this.detailsError = null;
  };
}

export const salesLeadStore = new SalesLeadStore();
