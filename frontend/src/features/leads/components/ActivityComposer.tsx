import { useState, type FormEvent } from 'react';
import { CircleAlert, Send } from 'lucide-react';
import { createActivity, getErrorMessage } from '@/features/leads/api/leadsApi';
import { activityKinds } from '@/features/leads/constants';
import type { ActivityType, SalesLeadActivity } from '@/features/leads/types';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast-context';

type ActivityComposerProps = {
  leadId: string;
  salesLeadRowVersion: string;
  onCreated: (activity: SalesLeadActivity) => void;
};

const ActivityComposer = ({ leadId, salesLeadRowVersion, onCreated }: ActivityComposerProps) => {
  const { showToast } = useToast();
  const [activityType, setActivityType] = useState<ActivityType>('Call');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanDescription = description.trim();
    if (!cleanDescription) return;

    setIsSubmitting(true);
    setActivityError(null);
    try {
      const activity = await createActivity(
        leadId,
        activityType,
        cleanDescription,
        salesLeadRowVersion,
      );
      onCreated(activity);
      setDescription('');
      showToast('Follow-up activity saved.', 'success');
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        'Activity was not saved. Your note is still here; try again.',
      );
      setActivityError(message);
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="rounded-[7px] border border-[#e4e8e0] bg-[#fafbf8] p-4 max-[680px]:p-[13px]"
      onSubmit={handleSubmit}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="m-0 text-xs font-bold">Log a follow-up</h4>
        <span className="text-[10px] text-[#909890]">Saved to this lead</span>
      </div>
      <Tabs
        className="my-[13px] mb-2.5"
        value={activityType}
        onValueChange={(value) => {
          const selected = activityKinds.find((kind) => kind.type === value);
          if (selected) setActivityType(selected.type);
        }}
      >
        <TabsList aria-label="Activity type" className="flex gap-1.5">
          {activityKinds.map(({ type, label, icon: Icon }) => (
            <TabsTrigger key={type} value={type}>
              <Icon size={15} />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <label className="sr-only" htmlFor="activity-description">
        Activity description
      </label>
      <Textarea
        id="activity-description"
        className="min-h-[76px] w-full resize-y rounded-[5px] border border-[#e1e5de] bg-white px-[11px] py-2.5 text-[11px] leading-[1.5] text-ink placeholder:text-[#a3aaa4] disabled:cursor-not-allowed disabled:opacity-60"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder={
          activityType === 'Call'
            ? 'What happened on the call?'
            : `Add a ${activityType.toLowerCase()} summary...`
        }
        maxLength={1000}
        required
        rows={3}
        disabled={isSubmitting}
      />
      <div className="mt-[9px] flex items-center justify-between gap-2.5">
        <span className="text-[10px] text-[#9aa19b]">{description.length} / 1000</span>
        <button
          className="inline-flex min-h-[34px] items-center justify-center gap-[7px] rounded-[5px] bg-green px-[13px] text-[10px] font-bold text-white transition hover:-translate-y-px hover:bg-[#194b3b] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none"
          type="submit"
          disabled={isSubmitting || !description.trim()}
        >
          {isSubmitting ? (
            <>
              <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
              Saving
            </>
          ) : (
            <>
              <Send size={15} />
              Save activity
            </>
          )}
        </button>
      </div>
      {activityError && (
        <p
          className="mt-2.5 mb-0 flex items-start gap-1.5 text-[10px] leading-[1.4] text-[#a64e37]"
          role="alert"
        >
          <CircleAlert size={15} />
          {activityError}
        </p>
      )}
    </form>
  );
};

export default ActivityComposer;
