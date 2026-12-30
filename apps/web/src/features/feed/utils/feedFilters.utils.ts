import {
  FEED_FILTER_NAMES,
  FEED_FILTER_TIERS,
  FEED_PATH,
} from '../const/feed.constants';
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

/** The feed's address with these filters, an undefined one is off */
export const buildFeedAddress = (filters: FeedFilters) => {
  const params = new URLSearchParams();

  for (const name of FEED_FILTER_NAMES) {
    const value = filters[name];
    if (value !== undefined) {
      params.set(name, value);
    }
  }

  // a comma needs no escaping there, so the address reads tier=S,A
  const search = params.toString().replaceAll('%2C', ',');
  return search ? `${FEED_PATH}?${search}` : FEED_PATH;
};

export const countFeedFilters = (filters: FeedFilters) =>
  Object.keys(filters).length;

/** The known tiers in a tier filter, highest first */
export const readFilterTiers = (value = '') => {
  const names = value.split(',').map((name) => name.trim());
  return FEED_FILTER_TIERS.filter((tier) => names.includes(tier));
};
