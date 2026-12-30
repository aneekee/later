import { FEED_FILTER_NAMES } from '../const/feed.constants';
import type { FeedFilters } from '../types/feed.types';

/**
 * The filters that are on in a URL's search part. A blank q is off. Any other value is kept
 * as it is, also an empty or an unknown one, so the API answers it with an error
 */
export const readFeedFilters = (search: string): FeedFilters => {
  const params = new URLSearchParams(search);
  const filters: FeedFilters = {};

  for (const name of FEED_FILTER_NAMES) {
    const value = params.get(name);
    if (value === null || (name === 'q' && !value.trim())) {
      continue;
    }
    filters[name] = value;
  }

  return filters;
};

export const countFeedFilters = (filters: FeedFilters) =>
  Object.keys(filters).length;
