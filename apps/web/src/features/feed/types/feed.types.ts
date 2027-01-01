import type {
  GetFeedOrderQueryParams,
  MarkNotesSeenRequestBody,
} from '@later/types';

export type FeedFilters = Partial<
  Record<keyof GetFeedOrderQueryParams, string>
>;

export interface MarkNotesSeenParams {
  body: MarkNotesSeenRequestBody;
}
