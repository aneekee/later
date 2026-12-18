import type { NoteTier } from '@later/types';

import type { NoteTierStyle } from '../types/notes.types';

// keep in sync with the API note validation
export const NOTE_MAX_LENGTH = 1000;

// links in the note text are rendered as anchors
export const URL_REGEX = /https?:\/\/[^\s]+/g;

/**
 * The tier slider stops, declared left to right (D lowest): the key order is the slider order.
 * light / dark are the filled track color per theme, glow marks the top tier.
 * A new tier in @later/types fails type checks until it's added here.
 */
export const NOTE_TIER_STYLES: Record<NoteTier, NoteTierStyle> = {
  D: { light: '#af52de', dark: '#bf5af2' },
  C: { light: '#007aff', dark: '#0a84ff' },
  B: { light: '#34c759', dark: '#30d158' },
  A: { light: '#ffcc00', dark: '#ffd60a' },
  S: { light: '#ff9500', dark: '#ff9f0a', glow: true },
};

// the tiers in slider order, lowest first
export const NOTE_TIERS = Object.keys(NOTE_TIER_STYLES) as NoteTier[];

// tier changes are sent to BE in one request after this pause
export const NOTE_TIER_DEBOUNCE_MS = 600;
