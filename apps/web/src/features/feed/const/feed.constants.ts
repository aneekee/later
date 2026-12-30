import type { FeedNoProject, NoteTier } from '@later/types';

import { NOTE_TIERS } from '@/features/notes/const/notes.constants';

import type { FeedFilters } from '../types/feed.types';

export const FEED_PATH = '/feed';

export const FEED_PAGE_SIZE = 10;

// a Record, so a filter that is missing here fails type checks.
// The page's URL holds the filters in this order
const FEED_FILTERS: Record<keyof FeedFilters, true> = {
  q: true,
  tier: true,
  project: true,
};

// the filters' names, the same in the page's URL and in the order's request
export const FEED_FILTER_NAMES = Object.keys(
  FEED_FILTERS,
) as (keyof FeedFilters)[];

// the tiers as the filter shows them, highest first
export const FEED_FILTER_TIERS: NoteTier[] = NOTE_TIERS.toReversed();

// the project filter's value for the notes in no project
export const FEED_NO_PROJECT: FeedNoProject = 'none';

// keep in sync with the API feed order validation
export const FEED_KEYWORD_MAX_LENGTH = 100;

// a typed keyword applies after this pause
export const FEED_KEYWORD_DEBOUNCE_MS = 400;
