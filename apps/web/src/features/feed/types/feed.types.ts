import type { MarkNotesSeenRequestBody } from '@later/types';

export interface FeedOrderData {
  // fixed for the visit, a deleted note keeps its position
  ids: string[];
  // the counter's total, lowered by deletes
  total: number;
}

export interface GetFeedNotesParams {
  visitId: number;
  ids: string[];
}

export interface MarkNotesSeenParams {
  body: MarkNotesSeenRequestBody;
}

export interface FeedTierStyle {
  light: string;
  dark: string;
  glow?: boolean;
}
