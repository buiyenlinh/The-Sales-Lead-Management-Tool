import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { ArrowLeft, CircleAlert } from 'lucide-react';
import { Link, Navigate, useOutletContext, useParams } from 'react-router-dom';
import type { AppOutletContext } from '@/app/AppLayout';
import { Button } from '@/components/ui/button';
import ActivityComposer from '@/features/leads/components/ActivityComposer';
import ActivityTimeline from '@/features/leads/components/ActivityTimeline';
import LeadProfile from '@/features/leads/components/LeadProfile';
import { salesLeadStore } from '@/features/leads/store/salesLeadStore';
import { useAbortController } from '@/lib/useAbortController';

const LeadDetailsPage = observer(() => {
  const { leadId } = useParams<{ leadId: string }>();
  const { setApiConnectionState } = useOutletContext<AppOutletContext>();
  const createAbortController = useAbortController();
  const { salesLeadDetails, isDetailsLoading, detailsError } = salesLeadStore;

  useEffect(() => {
    if (!leadId) return;

    const controller = createAbortController();
    void salesLeadStore.loadSalesLead(leadId, controller.signal, setApiConnectionState);
    return () => controller.abort();
  }, [createAbortController, leadId, setApiConnectionState]);

  const handleActivityUpdated = (activity: Parameters<typeof salesLeadStore.updateActivity>[0]) => {
    salesLeadStore.updateActivity(activity);
  };

  const handleActivityCreated = async (
    activity: Parameters<typeof salesLeadStore.addActivity>[0],
  ) => {
    if (!salesLeadStore.salesLeadDetails) return;
    const salesLeadId = salesLeadStore.salesLeadDetails.id;
    salesLeadStore.addActivity(activity);
    await salesLeadStore.refreshSalesLead(salesLeadId);
  };

  if (!leadId) return <Navigate to="/" replace />;

  return (
    <main className="mx-auto max-w-[1440px] px-[clamp(20px,5vw,76px)] pt-[41px] pb-[25px] max-[850px]:pt-[30px] max-[680px]:px-[14px] max-[680px]:pt-[25px] max-[680px]:pb-[18px]">
      <div className="mb-4 flex items-center gap-4 max-[680px]:items-start max-[680px]:flex-col max-[680px]:gap-2.5">
        <Button asChild className="gap-[7px] text-[#64736a]" variant="outline" size="sm">
          <Link to="/">
            <ArrowLeft size={15} />
            Back to leads
          </Link>
        </Button>
        <p className="m-0 text-[10px] font-bold tracking-[1.2px] text-[#7e8781]">LEAD WORKSPACE</p>
      </div>

      {isDetailsLoading ? (
        <section
          className="flex min-h-[470px] flex-col items-center justify-center gap-2.5 p-7 text-center text-xs text-[#7f8881]"
          role="status"
        >
          Opening lead<span className="animate-pulse">...</span>
        </section>
      ) : detailsError ? (
        <section
          className="flex min-h-[470px] flex-col items-center justify-center gap-2.5 p-7 text-center text-xs text-[#a64e37]"
          role="alert"
        >
          <CircleAlert size={20} />
          <p className="m-0 max-w-[300px] leading-relaxed">{detailsError}</p>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Return to leads</Link>
          </Button>
        </section>
      ) : salesLeadDetails ? (
        <section
          className="overflow-hidden rounded-[9px] border border-[#e1e4dc] bg-paper shadow-[0_12px_35px_rgba(34,49,40,.045)]"
          aria-label="Lead details"
        >
          <LeadProfile salesLead={salesLeadDetails} onClosed={salesLeadStore.setSalesLeadDetails} />
          <ActivityTimeline
            activities={salesLeadDetails.activities}
            isClosed={salesLeadDetails.status === 'Closed'}
            onActivityUpdated={handleActivityUpdated}
          />
          {salesLeadDetails.status !== 'Closed' && (
            <div className="px-[clamp(20px,3vw,38px)] pb-[27px] max-[680px]:px-[17px] max-[680px]:pb-5">
              <ActivityComposer
                leadId={salesLeadDetails.id}
                salesLeadRowVersion={salesLeadDetails.rowVersion}
                onCreated={handleActivityCreated}
              />
            </div>
          )}
        </section>
      ) : null}
      <footer className="flex justify-between px-0.5 pt-[15px] text-[10px] text-[#9aa19a] max-[680px]:text-[9px]">
        <span className="font-bold tracking-[1px]">LEAD DESK</span>
        <span>Sales follow-up, made clearer.</span>
      </footer>
    </main>
  );
});

export default LeadDetailsPage;
