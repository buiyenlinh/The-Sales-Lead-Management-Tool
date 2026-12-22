import { useState, type FormEvent } from 'react';
import { Check, Clock3, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { updateActivity, getErrorMessage } from '@/features/leads/api/leadsApi';
import { activityKinds } from '@/features/leads/constants';
import type { ActivityType, SalesLeadActivity } from '@/features/leads/types';
import { formatDate } from '@/features/leads/utils';
import { useToast } from '@/components/ui/toast-context';

type ActivityTimelineProps = {
  activities: SalesLeadActivity[];
  isClosed: boolean;
  onActivityUpdated: (activity: SalesLeadActivity) => void;
};

const ActivityTimeline = ({ activities, isClosed, onActivityUpdated }: ActivityTimelineProps) => {
  return (
    <section className="px-[clamp(20px,3vw,38px)] py-[22px] pb-[27px] max-[680px]:px-[17px] max-[680px]:py-[19px] max-[680px]:pb-5">
      <div className="flex items-end justify-between gap-2.5">
        <div>
          <p className="mb-[5px] text-[10px] font-bold tracking-[1.2px] text-[#7e8781]">
            FOLLOW-UP
          </p>
          <h3 className="m-0 text-[15px] font-bold">
            Activity history{' '}
            <span className="ml-1 text-[11px] font-medium text-[#909890]">{activities.length}</span>
          </h3>
        </div>
        <span className="inline-flex items-center gap-[5px] text-[10px] text-[#939a94]">
          <Clock3 size={14} />
          Oldest first
        </span>
      </div>

      {activities.length > 0 ? (
        <div className="relative my-[19px] mb-5 max-h-[300px] overflow-y-auto pr-2">
          <span
            className="absolute top-[17px] bottom-[17px] left-[15px] w-px bg-[#e4e8e1]"
            aria-hidden="true"
          />
          <ol
            className="flex list-none flex-col gap-0 p-0"
            aria-label="Activity history"
            aria-live="polite"
          >
            {activities.map((activity) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isClosed={isClosed}
                onUpdated={onActivityUpdated}
              />
            ))}
          </ol>
        </div>
      ) : (
        <div className="my-[13px] mb-[18px] flex min-h-14 items-center gap-[13px] text-[#909790]">
          <span className="size-[31px] shrink-0 rounded-full border border-dashed border-[#cfd7ce]" />
          <p className="m-0 text-[11px]">
            {isClosed
              ? 'No follow-ups logged.'
              : 'No follow-ups logged. Start the conversation below.'}
          </p>
        </div>
      )}
      {isClosed && (
        <p className="m-0 text-[11px] text-[#909790]">
          This lead is closed. Activity history is read-only.
        </p>
      )}
    </section>
  );
};

type ActivityItemProps = {
  activity: SalesLeadActivity;
  isClosed: boolean;
  onUpdated: (activity: SalesLeadActivity) => void;
};

const ActivityItem = ({ activity, isClosed, onUpdated }: ActivityItemProps) => {
  const { showToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [type, setType] = useState<ActivityType>(activity.type);
  const [description, setDescription] = useState(activity.description);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kind = activityKinds.find((item) => item.type === activity.type);
  const Icon = kind?.icon ?? activityKinds[2].icon;

  const startEditing = () => {
    if (isClosed) return;
    setType(activity.type);
    setDescription(activity.description);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setType(activity.type);
    setDescription(activity.description);
    setError(null);
    setIsEditing(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isClosed) return;
    const cleanDescription = description.trim();
    if (!cleanDescription) return;

    setIsSaving(true);
    setError(null);
    try {
      const updatedActivity = await updateActivity(
        activity.salesLeadId,
        activity.id,
        type,
        cleanDescription,
        activity.rowVersion,
      );
      onUpdated(updatedActivity);
      setIsEditing(false);
      showToast('Activity updated.', 'success');
    } catch (requestError: unknown) {
      const message = getErrorMessage(
        requestError,
        'Activity was not updated. Your changes are still here; try again.',
      );
      setError(message);
      showToast(message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li className="relative flex gap-3 pb-[17px] last:pb-0">
      <span
        className={`z-[1] grid size-[31px] shrink-0 place-items-center rounded-full border border-[#e5e9e2] bg-white text-green ${
          activity.type === 'Email'
            ? 'bg-[#eff6f6] text-[#3e7186]'
            : activity.type === 'Note'
              ? 'bg-[#faf5e9] text-[#a47836]'
              : ''
        }`}
      >
        <Icon size={15} />
      </span>
      <div className="min-w-0 flex-1 pt-[3px]">
        {isEditing && !isClosed ? (
          <form
            className="rounded-md border border-[#e4e8e0] bg-[#fafbf8] p-3"
            onSubmit={handleSubmit}
          >
            <Tabs
              value={type}
              onValueChange={(value) => {
                const selected = activityKinds.find((item) => item.type === value);
                if (selected) setType(selected.type);
              }}
            >
              <TabsList aria-label="Edit activity type" className="mb-2 flex flex-wrap gap-1.5">
                {activityKinds.map(({ type: option, label, icon: ActivityIcon }) => (
                  <TabsTrigger key={option} value={option}>
                    <ActivityIcon size={14} />
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <label className="sr-only" htmlFor={`activity-description-${activity.id}`}>
              Edit activity description
            </label>
            <Textarea
              id={`activity-description-${activity.id}`}
              aria-label="Edit activity description"
              className="min-h-[72px] resize-y text-[11px]"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
              required
              rows={3}
              disabled={isSaving}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#9aa19b]">{description.length} / 1000</span>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={cancelEditing}
                >
                  <X size={13} />
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSaving || !description.trim()}>
                  <Check size={13} />
                  {isSaving ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </div>
            {error && (
              <p className="mt-2 mb-0 text-[10px] text-[#a64e37]" role="alert">
                {error}
              </p>
            )}
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-[5px]">
              <strong className="text-[11px] text-[#39423c]">{activity.type}</strong>
              <div className="flex items-center gap-2">
                <time className="text-[10px] text-[#939a94]" dateTime={activity.createdAt}>
                  {formatDate(activity.createdAt, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
                {!isClosed && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[10px]"
                    aria-label={`Edit ${activity.type} activity`}
                    onClick={startEditing}
                  >
                    <Pencil size={12} />
                    Edit
                  </Button>
                )}
              </div>
            </div>
            <p className="mt-1.5 mb-0 break-words text-[11px] leading-[1.55] text-[#68716b]">
              {activity.description}
            </p>
          </>
        )}
      </div>
    </li>
  );
};

export default ActivityTimeline;
