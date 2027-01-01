import {
  FEED_FILTER_NAMES,
  FEED_FILTER_TIERS,
  FEED_PATH,
} from '../const/feed.constants';
import type { FeedFilters } from '../types/feed.types';

export const readFeedFilters = (search: string): FeedFilters => {
  const params = new URLSearchParams(search);
  const filters: FeedFilters = {};

  for (const name of FEED_FILTER_NAMES) {
    const value = params.get(name);
    const isBlankKeyword = name === 'q' && !value?.trim();
    if (value !== null && !isBlankKeyword) {
      filters[name] = value;
    }
  }

  return filters;
};

export const buildFeedAddress = (filters: FeedFilters) => {
  const params = new URLSearchParams();

  for (const name of FEED_FILTER_NAMES) {
    const value = filters[name];
    if (value !== undefined) {
      params.set(name, value);
    }
  }

  const readableSearch = params.toString().replaceAll('%2C', ',');
  return readableSearch ? `${FEED_PATH}?${readableSearch}` : FEED_PATH;
};

export const countFeedFilters = (filters: FeedFilters) =>
  Object.keys(filters).length;

export const readFilterTiers = (value = '') => {
  const names = value.split(',').map((name) => name.trim());
  return FEED_FILTER_TIERS.filter((tier) => names.includes(tier));
};
