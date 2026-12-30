import type { FeedNoProject, NoteTier } from '@later/types';

/**
 * Each tier multiplies the time since the note was last seen,
 * so higher tiers come back proportionally sooner while every note keeps rotating.
 * A just seen note has no staleness to multiply, so it always goes to the back
 */
export const FEED_TIER_FACTOR: Record<NoteTier, number> = {
  S: 16,
  A: 8,
  B: 4,
  C: 2,
  D: 1,
};

/**
 * The longest keyword the feed can be filtered by, once trimmed
 */
export const FEED_KEYWORD_MAX_LENGTH = 100;

/**
 * The project filter's value for the notes that are in no project
 */
export const FEED_NO_PROJECT: FeedNoProject = 'none';
