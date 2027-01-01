import type { FeedNoProject, NoteTier } from '@later/types';

import { NOTE_TIERS } from '@/features/notes/const/notes.constants';

import type { FeedFilters } from '../types/feed.types';

export const FEED_PATH = '/feed';

export const FEED_PAGE_SIZE = 10;

const FEED_FILTERS: Record<keyof FeedFilters, true> = {
  q: true,
  tier: true,
  project: true,
};

export const FEED_FILTER_NAMES = Object.keys(
  FEED_FILTERS,
) as (keyof FeedFilters)[];

export const FEED_FILTER_TIERS: NoteTier[] = NOTE_TIERS.toReversed();

export const FEED_NO_PROJECT: FeedNoProject = 'none';

export const FEED_ANY_PROJECT_LABEL = 'Any project';
export const FEED_NO_PROJECT_LABEL = 'No project';

export const FEED_KEYWORD_MAX_LENGTH = 100;

export const FEED_KEYWORD_DEBOUNCE_MS = 400;
