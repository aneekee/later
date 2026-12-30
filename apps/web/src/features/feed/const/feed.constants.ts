import type { NoteTier } from '@later/types';

import { NOTE_TIERS } from '@/features/notes/const/notes.constants';

import type { FeedFilters } from '../types/feed.types';

export const FEED_PATH = '/feed';

export const FEED_PAGE_SIZE = 10;

// the filters' names, the same in the page's URL and in the order's request
export const FEED_FILTER_NAMES: (keyof FeedFilters)[] = [
  'q',
  'tier',
  'project',
];

// the tiers as the filter shows them, highest first
export const FEED_FILTER_TIERS: NoteTier[] = NOTE_TIERS.toReversed();

// the project filter's value for the notes in no project
export const FEED_NO_PROJECT = 'none';

// keep in sync with the API feed order validation
export const FEED_KEYWORD_MAX_LENGTH = 100;

// a typed keyword applies after this pause
export const FEED_KEYWORD_DEBOUNCE_MS = 400;
