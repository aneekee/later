import type {
  GetFeedOrderQueryParams,
  MarkNotesSeenRequestBody,
} from '@later/types';

// the order's params as the page's URL holds them. They can be invalid: the API checks them
export type FeedFilters = Partial<
  Record<keyof GetFeedOrderQueryParams, string>
>;

export interface MarkNotesSeenParams {
  body: MarkNotesSeenRequestBody;
}
