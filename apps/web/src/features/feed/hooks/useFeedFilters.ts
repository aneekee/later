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
  appliedKeyword?: string;
}

export const useFeedFilters = () => {
  const { search } = useLocation();
  const navigate = useNavigate();

  const filters = useMemo(() => readFeedFilters(search), [search]);

  const [typed, setTyped] = useState<TypedSearch>();

  const urlKeyword = filters.q ?? '';
  const [lastUrlKeyword, setLastUrlKeyword] = useState(urlKeyword);
  if (lastUrlKeyword !== urlKeyword) {
    setLastUrlKeyword(urlKeyword);
    const isChangedOutsideField = urlKeyword !== typed?.appliedKeyword;
    if (isChangedOutsideField) {
      setTyped(undefined);
    }
  }

  const changeFiltersIfOnFeed = useCallback(
    (change: (current: FeedFilters) => FeedFilters) => {
      const { pathname, search: currentSearch } = window.location;
      const isOnFeed = matchPath(FEED_PATH, pathname) !== null;
      if (!isOnFeed) {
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
      const isOnFeed = changeFiltersIfOnFeed((current) =>
        keyword === current.q?.trim()
          ? current
          : { ...current, q: keyword || undefined },
      );
      setTyped(isOnFeed ? { text, appliedKeyword: keyword } : undefined);
    },
    [changeFiltersIfOnFeed],
  );

  useEffect(() => {
    if (!typed || typed.text.trim() === typed.appliedKeyword) {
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
    setTyped((current) => ({
      text,
      appliedKeyword: current?.appliedKeyword,
    }));
  };

  const submitSearchText = () => {
    if (typed) {
      applySearchText(typed.text);
    }
  };

  const toggleTier = (tier: NoteTier) => {
    changeFiltersIfOnFeed((current) => {
      const tiers = readFilterTiers(current.tier);
      const nextTiers = FEED_FILTER_TIERS.filter(
        (t) => tiers.includes(t) !== (t === tier),
      );
      return { ...current, tier: nextTiers.join(',') || undefined };
    });
  };

  const changeProject = (project?: string) => {
    changeFiltersIfOnFeed((current) => ({ ...current, project }));
  };

  const clearFilters = useCallback(() => {
    setTyped({ text: '', appliedKeyword: '' });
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
