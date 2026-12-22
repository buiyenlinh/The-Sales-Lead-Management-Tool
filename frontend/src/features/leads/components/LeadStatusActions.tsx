import { useState } from 'react';
import { AlertCircle, Check, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { closeSalesLead, getErrorMessage } from '@/features/leads/api/leadsApi';
import type { SalesLeadDetails } from '@/features/leads/types';
import { useToast } from '@/components/ui/toast-context';

type LeadStatusActionsProps = {
  salesLead: SalesLeadDetails;
  onClosed: (salesLead: SalesLeadDetails) => void;
};

const LeadStatusActions = ({ salesLead, onClosed }: LeadStatusActionsProps) => {
  const { showToast } = useToast();
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (salesLead.status !== 'InProgress') return null;

  const handleClose = async () => {
    setIsClosing(true);
    setError(null);
    try {
      const closedSalesLead = await closeSalesLead(salesLead.id, salesLead.rowVersion);
      onClosed(closedSalesLead);
      showToast('Lead closed successfully.', 'success');
    } catch (requestError: unknown) {
      const message = getErrorMessage(requestError, 'Could not close this lead. Please try again.');
      setError(message);
      showToast(message, 'error');
    } finally {
      setIsClosing(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        className="gap-1.5"
        variant="outline"
        size="sm"
        type="button"
        disabled={isClosing}
        onClick={handleClose}
      >
        {isClosing ? <LoaderCircle className="animate-spin" size={14} /> : <Check size={14} />}
        {isClosing ? 'Closing...' : 'Close lead'}
      </Button>
      {error && (
        <p
          className="m-0 flex max-w-[220px] items-start gap-1 text-right text-[10px] leading-[1.4] text-[#a64e37]"
          role="alert"
        >
          <AlertCircle className="mt-0.5 shrink-0" size={13} />
          {error}
        </p>
      )}
    </div>
  );
};

export default LeadStatusActions;
