import type { FeedFilters } from '../types/feed.types';

export const FEED_PAGE_SIZE = 10;

// the filters' names, the same in the page's URL and in the order's request
export const FEED_FILTER_NAMES: (keyof FeedFilters)[] = [
  'q',
  'tier',
  'project',
];
