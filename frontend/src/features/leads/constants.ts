import { Mail, MessageSquareText, Phone } from 'lucide-react';
import type { ActivityType } from '@/features/leads/types';

export const pageSize = 10;

export type ActivityKind = { type: ActivityType; label: string; icon: typeof Phone };

export const activityKinds: ActivityKind[] = [
  { type: 'Call', label: 'Call', icon: Phone },
  { type: 'Email', label: 'Email', icon: Mail },
  { type: 'Note', label: 'Note', icon: MessageSquareText },
];
