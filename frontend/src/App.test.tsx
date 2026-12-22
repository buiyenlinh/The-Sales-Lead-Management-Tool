import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '@/app/AppRoutes';
import {
  closeSalesLead,
  createActivity,
  getSalesLead,
  getSalesLeads,
  updateActivity,
} from '@/features/leads/api/leadsApi';
import type { SalesLeadActivity, SalesLeadDetails, SalesLeadPage } from '@/features/leads/types';
import { salesLeadStore } from '@/features/leads/store/salesLeadStore';

vi.mock('@/features/leads/api/leadsApi', () => ({
  closeSalesLead: vi.fn(),
  createActivity: vi.fn(),
  getErrorMessage: (_error: unknown, fallback: string) => fallback,
  getSalesLead: vi.fn(),
  getSalesLeads: vi.fn(),
  updateActivity: vi.fn(),
}));

const inbox: SalesLeadPage = {
  items: [
    {
      id: 'lead-1',
      customerName: 'Sam Rivera',
      email: 'sam@example.com',
      phone: '555-0100',
      status: 'New',
      createdAt: '2026-02-10T09:00:00',
      rowVersion: 'AQEBAQEBAQEBAQE=',
    },
  ],
  page: 1,
  pageSize: 10,
  totalCount: 1,
};

const leadDetails: SalesLeadDetails = {
  ...inbox.items[0],
  message: 'Interested in the hybrid model.',
  activities: [],
};

const inProgressLeadDetails: SalesLeadDetails = {
  ...leadDetails,
  status: 'InProgress',
};

const closedLeadDetails: SalesLeadDetails = {
  ...inProgressLeadDetails,
  status: 'Closed',
};

const savedActivity: SalesLeadActivity = {
  id: 'activity-1',
  salesLeadId: 'lead-1',
  type: 'Email',
  description: 'Sent the vehicle specification sheet.',
  createdAt: '2026-02-10T10:15:00',
  createdBy: null,
  rowVersion: 'AgICAgICAgICAgI=',
};

describe('lead workspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    salesLeadStore.reset();
    vi.mocked(getSalesLeads).mockResolvedValue(inbox);
    vi.mocked(getSalesLead).mockResolvedValue(leadDetails);
    vi.mocked(closeSalesLead).mockResolvedValue(closedLeadDetails);
    vi.mocked(createActivity).mockResolvedValue(savedActivity);
    vi.mocked(updateActivity).mockResolvedValue(savedActivity);
  });

  const renderApp = (initialEntry = '/') => {
    return render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>,
    );
  };

  it('loads lead details and persists a follow-up activity', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(await screen.findByText('New')).toBeInTheDocument();
    await user.click(await screen.findByRole('link', { name: /Sam Rivera/ }));
    expect(await screen.findByRole('heading', { name: 'Sam Rivera' })).toBeInTheDocument();
    expect(screen.getByText('Interested in the hybrid model.')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Email' }));
    await user.type(
      screen.getByLabelText('Activity description'),
      'Sent the vehicle specification sheet.',
    );
    await user.click(screen.getByRole('button', { name: 'Save activity' }));

    await waitFor(() => {
      expect(createActivity).toHaveBeenCalledWith(
        'lead-1',
        'Email',
        'Sent the vehicle specification sheet.',
        'AQEBAQEBAQEBAQE=',
      );
    });
    expect(await screen.findByText('Sent the vehicle specification sheet.')).toBeInTheDocument();
    expect(screen.getByLabelText('Activity description')).toHaveValue('');
    expect(await screen.findByText('In progress')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close lead' })).toBeInTheDocument();
    expect(await screen.findByText('Follow-up activity saved.')).toBeInTheDocument();
  });

  it('keeps the description when saving an activity fails', async () => {
    const user = userEvent.setup();
    vi.mocked(createActivity).mockRejectedValue(new Error('offline'));
    renderApp();

    await user.click(await screen.findByRole('link', { name: /Sam Rivera/ }));
    await screen.findByRole('heading', { name: 'Sam Rivera' });
    const descriptionField = screen.getByLabelText('Activity description');
    await user.type(descriptionField, 'Customer asked for a callback tomorrow.');
    await user.click(screen.getByRole('button', { name: 'Save activity' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Activity was not saved. Your note is still here; try again.',
    );
    expect(descriptionField).toHaveValue('Customer asked for a callback tomorrow.');
  });

  it('shows the API connection state and retries the inbox', async () => {
    const user = userEvent.setup();
    vi.mocked(getSalesLeads).mockRejectedValueOnce(new Error('API unavailable'));
    renderApp();

    expect(await screen.findByText('API unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('API connected')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sam Rivera/ })).toBeInTheDocument();
    expect(getSalesLeads).toHaveBeenCalledTimes(2);
    expect(getSalesLeads).toHaveBeenCalledWith(1, 10, expect.any(AbortSignal));
  });

  it('paginates and refreshes the inbox', async () => {
    const user = userEvent.setup();
    const secondPage: SalesLeadPage = {
      ...inbox,
      items: [{ ...inbox.items[0], id: 'lead-11', customerName: 'Jamie Chen' }],
      page: 2,
      totalCount: 21,
    };
    vi.mocked(getSalesLeads).mockImplementation((page) =>
      Promise.resolve({ ...(page === 2 ? secondPage : inbox), page, totalCount: 21 }),
    );
    renderApp();

    await screen.findByRole('link', { name: /Sam Rivera/ });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('2 / 3')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Jamie Chen/ })).toBeInTheDocument();
    expect(getSalesLeads).toHaveBeenLastCalledWith(2, 10, expect.any(AbortSignal));

    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(await screen.findByText('1 / 3')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Sam Rivera/ })).toBeInTheDocument();
    expect(getSalesLeads).toHaveBeenLastCalledWith(1, 10, expect.any(AbortSignal));

    await user.click(screen.getByRole('button', { name: 'Refresh leads inbox' }));
    await waitFor(() => expect(getSalesLeads).toHaveBeenCalledTimes(4));
  });

  it('applies customer-name search on submit and combines it with status filtering', async () => {
    const user = userEvent.setup();
    const secondPageLead = {
      ...inbox.items[0],
      id: 'lead-11',
      customerName: 'Jamie Chen',
    };
    vi.mocked(getSalesLeads).mockImplementation(
      (requestedPage, _requestedPageSize, _signal, filters) =>
        Promise.resolve({
          ...inbox,
          items: requestedPage === 2 ? [secondPageLead] : inbox.items,
          page: requestedPage,
          totalCount: filters?.customerName || filters?.status ? 1 : 21,
        }),
    );
    renderApp();

    await screen.findByRole('link', { name: /Sam Rivera/ });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('2 / 3')).toBeInTheDocument();

    const searchButton = screen.getByRole('button', { name: 'Search leads' });
    expect(searchButton).toBeDisabled();
    const callsBeforeTyping = vi.mocked(getSalesLeads).mock.calls.length;
    await user.type(screen.getByRole('searchbox', { name: 'Search customer name' }), 'Rivera');
    expect(searchButton).toBeEnabled();
    expect(getSalesLeads).toHaveBeenCalledTimes(callsBeforeTyping);
    await user.click(searchButton);

    await waitFor(() => {
      expect(getSalesLeads).toHaveBeenLastCalledWith(1, 10, expect.any(AbortSignal), {
        customerName: 'Rivera',
      });
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by status' }),
      'InProgress',
    );
    await waitFor(() => {
      expect(getSalesLeads).toHaveBeenLastCalledWith(1, 10, expect.any(AbortSignal), {
        status: 'InProgress',
        customerName: 'Rivera',
      });
    });
    expect(await screen.findByText('1 / 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(getSalesLeads).toHaveBeenLastCalledWith(1, 10, expect.any(AbortSignal));
    });
    expect(screen.getByRole('searchbox', { name: 'Search customer name' })).toHaveValue('');
    expect(searchButton).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('shows the empty inbox and unavailable contact details', async () => {
    const emptyInbox: SalesLeadPage = { ...inbox, items: [], totalCount: 0 };
    vi.mocked(getSalesLeads).mockResolvedValueOnce(emptyInbox);
    renderApp();

    expect(await screen.findByText('No leads yet')).toBeInTheDocument();
    expect(screen.getByText('0–0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('shows fallback contact text for leads missing email or phone', async () => {
    vi.mocked(getSalesLeads).mockResolvedValueOnce({
      ...inbox,
      items: [
        { ...inbox.items[0], email: null, phone: null },
        { ...inbox.items[0], id: 'lead-2', customerName: 'Taylor Morgan', email: null },
      ],
      totalCount: 2,
    });
    renderApp();

    expect(await screen.findByText('Contact details unavailable')).toBeInTheDocument();
    expect(screen.getByText('555-0100')).toBeInTheDocument();
  });

  it('opens a lead details page directly from its route', async () => {
    renderApp('/leads/lead-1');

    expect(await screen.findByRole('heading', { name: 'Sam Rivera' })).toBeInTheDocument();
    expect(getSalesLead).toHaveBeenCalledWith('lead-1', expect.any(AbortSignal));
    expect(screen.getByRole('link', { name: /Back to leads/ })).toHaveAttribute('href', '/');
  });

  it('shows a lead with missing message and contact details', async () => {
    vi.mocked(getSalesLead).mockResolvedValueOnce({
      ...leadDetails,
      email: null,
      phone: null,
      message: null,
    });
    renderApp('/leads/lead-1');

    expect(
      await screen.findByText('No message was included with this enquiry.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No email')).toBeInTheDocument();
    expect(screen.getByText('No phone')).toBeInTheDocument();
  });

  it('shows an error when the lead details request fails', async () => {
    vi.mocked(getSalesLead).mockRejectedValueOnce(new Error('Lead unavailable'));
    renderApp('/leads/lead-1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load this lead. Please try again.',
    );
    expect(screen.getByRole('link', { name: 'Return to leads' })).toHaveAttribute('href', '/');
  });

  it('routes unknown paths to the not-found page', async () => {
    renderApp('/unknown');

    expect(
      await screen.findByRole('heading', { name: 'That lead isn’t here.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to leads' })).toHaveAttribute('href', '/');
  });

  it('closes an in-progress lead through the status API', async () => {
    const user = userEvent.setup();
    vi.mocked(getSalesLead).mockResolvedValueOnce(inProgressLeadDetails);
    renderApp('/leads/lead-1');

    await user.click(await screen.findByRole('button', { name: 'Close lead' }));

    await waitFor(() => {
      expect(closeSalesLead).toHaveBeenCalledWith('lead-1', 'AQEBAQEBAQEBAQE=');
    });
    expect(await screen.findByText('Closed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close lead' })).not.toBeInTheDocument();
  });

  it('keeps closed lead activity history read-only', async () => {
    vi.mocked(getSalesLead).mockResolvedValueOnce({
      ...closedLeadDetails,
      activities: [savedActivity],
    });
    renderApp('/leads/lead-1');

    const activityList = await screen.findByRole('list', { name: 'Activity history' });
    expect(within(activityList).getByText(savedActivity.description)).toBeInTheDocument();
    expect(within(activityList).queryByRole('button', { name: 'Edit Email activity' })).toBeNull();
    expect(screen.queryByLabelText('Activity description')).not.toBeInTheDocument();
    expect(
      screen.getByText('This lead is closed. Activity history is read-only.'),
    ).toBeInTheDocument();
  });

  it('shows an error when closing an in-progress lead fails', async () => {
    const user = userEvent.setup();
    vi.mocked(getSalesLead).mockResolvedValueOnce(inProgressLeadDetails);
    vi.mocked(closeSalesLead).mockRejectedValueOnce(new Error('Close failed'));
    renderApp('/leads/lead-1');

    await user.click(await screen.findByRole('button', { name: 'Close lead' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not close this lead. Please try again.',
    );
  });

  it('updates activity type and description through the activity API', async () => {
    const user = userEvent.setup();
    const editedActivity = {
      ...savedActivity,
      type: 'Note' as const,
      description: 'Updated activity details.',
    };
    vi.mocked(getSalesLead).mockResolvedValueOnce({ ...leadDetails, activities: [savedActivity] });
    vi.mocked(updateActivity).mockResolvedValueOnce(editedActivity);
    renderApp('/leads/lead-1');

    const activityList = await screen.findByRole('list', { name: 'Activity history' });
    await user.click(within(activityList).getByRole('button', { name: 'Edit Email activity' }));
    await user.click(within(activityList).getByRole('tab', { name: 'Note' }));
    const descriptionField = within(activityList).getByRole('textbox', {
      name: 'Edit activity description',
    });
    await user.clear(descriptionField);
    await user.type(descriptionField, 'Updated activity details.');
    await user.click(within(activityList).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateActivity).toHaveBeenCalledWith(
        'lead-1',
        'activity-1',
        'Note',
        'Updated activity details.',
        'AgICAgICAgICAgI=',
      );
    });
    expect(await screen.findByText('Updated activity details.')).toBeInTheDocument();
    expect(within(activityList).getByText('Note')).toBeInTheDocument();
  });

  it('keeps unsaved activity edits available when the update fails', async () => {
    const user = userEvent.setup();
    vi.mocked(getSalesLead).mockResolvedValueOnce({ ...leadDetails, activities: [savedActivity] });
    vi.mocked(updateActivity).mockRejectedValueOnce(new Error('offline'));
    renderApp('/leads/lead-1');

    const activityList = await screen.findByRole('list', { name: 'Activity history' });
    await user.click(within(activityList).getByRole('button', { name: 'Edit Email activity' }));
    const descriptionField = within(activityList).getByRole('textbox', {
      name: 'Edit activity description',
    });
    await user.clear(descriptionField);
    await user.type(descriptionField, 'Keep this edit for retry.');
    await user.click(within(activityList).getByRole('button', { name: 'Save changes' }));

    expect(await within(activityList).findByRole('alert')).toHaveTextContent(
      'Activity was not updated. Your changes are still here; try again.',
    );
    expect(descriptionField).toHaveValue('Keep this edit for retry.');
  });

  it('restores activity details when editing is cancelled', async () => {
    const user = userEvent.setup();
    vi.mocked(getSalesLead).mockResolvedValueOnce({ ...leadDetails, activities: [savedActivity] });
    renderApp('/leads/lead-1');

    const activityList = await screen.findByRole('list', { name: 'Activity history' });
    await user.click(within(activityList).getByRole('button', { name: 'Edit Email activity' }));
    await user.clear(
      within(activityList).getByRole('textbox', { name: 'Edit activity description' }),
    );
    await user.type(
      within(activityList).getByRole('textbox', { name: 'Edit activity description' }),
      'Discard this edit.',
    );
    await user.click(within(activityList).getByRole('button', { name: 'Cancel' }));

    expect(within(activityList).getByText(savedActivity.description)).toBeInTheDocument();
    expect(updateActivity).not.toHaveBeenCalled();
  });

  it('ignores a submission with a blank activity description', async () => {
    renderApp('/leads/lead-1');
    await screen.findByRole('heading', { name: 'Sam Rivera' });

    const descriptionField = screen.getByLabelText('Activity description');
    fireEvent.submit(descriptionField.closest('form')!);

    expect(createActivity).not.toHaveBeenCalled();
  });
});
