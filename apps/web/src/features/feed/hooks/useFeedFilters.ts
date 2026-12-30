import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { countFeedFilters, readFeedFilters } from '../utils/feedFilters.utils';

/** The feed's filters. The page's URL holds them, and they are the order's request params */
export const useFeedFilters = () => {
  const { search } = useLocation();
  const navigate = useNavigate();

  const filters = useMemo(() => readFeedFilters(search), [search]);

  const clearFilters = useCallback(() => {
    void navigate('/feed', { replace: true });
  }, [navigate]);

  return {
    filters,
    isFiltered: countFeedFilters(filters) > 0,
    clearFilters,
  };
};
