import { InfoIcon, SearchIcon } from 'lucide-react';
import type { CSSProperties } from 'react';

import { NOTE_TIER_STYLES } from '@/features/notes/const/notes.constants';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { formatNoteCount } from '@/shared/utils/note.util';

import {
  FEED_FILTER_TIERS,
  FEED_KEYWORD_MAX_LENGTH,
} from '../const/feed.constants';
import type { useFeedFilters } from '../hooks/useFeedFilters';
import { readFilterTiers } from '../utils/feedFilters.utils';
import { FeedProjectFilter } from './FeedProjectFilter';

interface Props {
  feedFilters: ReturnType<typeof useFeedFilters>;
  // unset without filters and until the order has loaded
  matchCount?: number;
}

export const FeedFilterControls = ({ feedFilters, matchCount }: Props) => {
  const {
    filters,
    isFiltered,
    searchText,
    changeSearchText,
    submitSearchText,
    toggleTier,
    changeProject,
    clearFilters,
  } = feedFilters;
  const tiers = readFilterTiers(filters.tier);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        {/* not type="search": some browsers draw a clear button in it */}
        <Input
          type="text"
          value={searchText}
          className="h-10 pl-8 md:h-8"
          aria-label="Search notes"
          placeholder="Search notes"
          autoComplete="off"
          maxLength={FEED_KEYWORD_MAX_LENGTH}
          onChange={(e) => changeSearchText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitSearchText();
            }
          }}
        />
      </div>
      <div role="group" aria-label="Tier" className="flex gap-1.5">
        {FEED_FILTER_TIERS.map((tier) => (
          <Button
            key={tier}
            variant="outline"
            aria-label={`Tier ${tier}`}
            aria-pressed={tiers.includes(tier)}
            className="h-10 min-w-0 flex-1 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground md:h-8 dark:aria-pressed:border-primary dark:aria-pressed:bg-primary"
            onClick={() => toggleTier(tier)}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-(--tier-light) dark:bg-(--tier-dark)"
              style={
                {
                  '--tier-light': NOTE_TIER_STYLES[tier].light,
                  '--tier-dark': NOTE_TIER_STYLES[tier].dark,
                } as CSSProperties
              }
            />
            {tier}
          </Button>
        ))}
      </div>
      <FeedProjectFilter value={filters.project} onChange={changeProject} />
      <p className="flex gap-2 text-xs leading-4 text-muted-foreground">
        <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
        Filtered views don&apos;t mark notes as seen
      </p>
      {isFiltered && (
        <div className="flex min-h-7 items-center justify-between gap-2">
          <span className="text-sm font-medium">
            {matchCount !== undefined &&
              `${formatNoteCount(matchCount)} ${matchCount === 1 ? 'matches' : 'match'}`}
          </span>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
};
