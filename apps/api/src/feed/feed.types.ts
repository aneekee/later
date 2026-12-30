import type { GetFeedOrderQueryParams } from '@later/types';

export interface GetFeedOrderServiceDto {
  userId: string;
  filters: GetFeedOrderQueryParams;
}

export interface MarkNotesSeenServiceDto {
  ids: string[];
  userId: string;
}
