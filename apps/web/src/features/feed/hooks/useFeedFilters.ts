import { useCallback, useEffect, useMemo, useState } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router';

import type { NoteTier } from '@later/types';

import {
  FEED_FILTER_TIERS,
  FEED_KEYWORD_DEBOUNCE_MS,
  FEED_PATH,
} from '../const/feed.constants';
import type { FeedFilters } from '../types/feed.types';
import {
  buildFeedAddress,
  countFeedFilters,
  readFeedFilters,
  readFilterTiers,
} from '../utils/feedFilters.utils';

interface TypedSearch {
  text: string;
  // the last keyword that went from the field into the URL
  applied?: string;
}

/**
 * The feed's filters. The page's URL holds them, and they are the order's request params.
 * Only the text of the search field is kept here: it goes into the URL after a pause
 */
export const useFeedFilters = () => {
  const { search } = useLocation();
  const navigate = useNavigate();

  const filters = useMemo(() => readFeedFilters(search), [search]);

  // unset until the user types, the field shows the URL's keyword then
  const [typed, setTyped] = useState<TypedSearch>();

  const urlKeyword = filters.q ?? '';
  const [lastUrlKeyword, setLastUrlKeyword] = useState(urlKeyword);
  if (lastUrlKeyword !== urlKeyword) {
    setLastUrlKeyword(urlKeyword);
    // the keyword changed outside the field, e.g. through the sidebar's link. When it came
    // from the field, the typed text stays: the user may have typed on since
    if (urlKeyword !== typed?.applied) {
      setTyped(undefined);
    }
  }

  // returns false when the user is already leaving the feed, nothing changes then
  const changeFilters = useCallback(
    (change: (current: FeedFilters) => FeedFilters) => {
      // the address and not the last render, which can be older: the router renders
      // a new address as a transition. So the user may also be leaving the feed already
      const { pathname, search: currentSearch } = window.location;
      // as the router matches it: /feed/ and /Feed open the feed too
      if (!matchPath(FEED_PATH, pathname)) {
        return false;
      }

      const current = readFeedFilters(currentSearch);
      const address = buildFeedAddress(change(current));
      if (address !== buildFeedAddress(current)) {
        void navigate(address, { replace: true });
      }
      return true;
    },
    [navigate],
  );

  const applySearchText = useCallback(
    (text: string) => {
      const keyword = text.trim();
      const isOnFeed = changeFilters((current) =>
        keyword === current.q?.trim()
          ? current
          : { ...current, q: keyword || undefined },
      );
      // leaving the feed drops the text. The feed can still be there after Back, when
      // the next page was slow to load, and it shows the URL's keyword then
      setTyped(isOnFeed ? { text, applied: keyword } : undefined);
    },
    [changeFilters],
  );

  useEffect(() => {
    if (!typed || typed.text.trim() === typed.applied) {
      return;
    }

    const timer = window.setTimeout(() => {
      applySearchText(typed.text);
    }, FEED_KEYWORD_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [typed, applySearchText]);

  const changeSearchText = (text: string) => {
    setTyped((current) => ({ text, applied: current?.applied }));
  };

  const submitSearchText = () => {
    if (typed) {
      applySearchText(typed.text);
    }
  };

  const toggleTier = (tier: NoteTier) => {
    changeFilters((current) => {
      const tiers = readFilterTiers(current.tier);
      const nextTiers = FEED_FILTER_TIERS.filter(
        (t) => tiers.includes(t) !== (t === tier),
      );
      return { ...current, tier: nextTiers.join(',') || undefined };
    });
  };

  const changeProject = (project?: string) => {
    changeFilters((current) => ({ ...current, project }));
  };

  const clearFilters = useCallback(() => {
    // empties the field at once and drops a keyword that is still waiting
    setTyped({ text: '', applied: '' });
    void navigate(FEED_PATH, { replace: true });
  }, [navigate]);

  const filterCount = countFeedFilters(filters);

  return {
    filters,
    filterCount,
    isFiltered: filterCount > 0,
    searchText: typed?.text ?? urlKeyword,
    changeSearchText,
    submitSearchText,
    toggleTier,
    changeProject,
    clearFilters,
  };
};
