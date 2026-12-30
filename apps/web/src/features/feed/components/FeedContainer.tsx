import { skipToken } from '@reduxjs/toolkit/query/react';
import { LayersIcon, SearchXIcon } from 'lucide-react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useNotesQuery } from '@/features/notes/api/notes.api';
import { NoteInput } from '@/features/notes/components/NoteInput';
import { LoadError } from '@/shared/components/LoadError';
import { Spinner } from '@/shared/components/ui/spinner';

import { useFeedOrderQuery } from '../api/feed.api';
import { useFeedFilters } from '../hooks/useFeedFilters';
import { useFeedScrollCounter } from '../hooks/useFeedScrollCounter';
import { splitIntoPages } from '../utils/feed.utils';
import { FeedEmpty } from './FeedEmpty';
import { FeedEnd } from './FeedEnd';
import { FeedFilterControls } from './FeedFilterControls';
import { FeedFilterMessage } from './FeedFilterMessage';
import { FeedFilterSheet } from './FeedFilterSheet';
import { FeedLoadMoreError } from './FeedLoadMoreError';
import { FeedPage } from './FeedPage';
import { FeedScrollCounter } from './FeedScrollCounter';
import { FeedSentinel } from './FeedSentinel';
import { FeedSkeleton } from './FeedSkeleton';

export const FeedContainer = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const feedFilters = useFeedFilters();
  const { filters, isFiltered, clearFilters } = feedFilters;
  // the same for the same filters, whatever else changes in the URL
  const filtersKey = JSON.stringify(filters);

  // the pages requested in this visit
  const [visit, setVisit] = useState({ filtersKey, pageCount: 1 });
  // other filters start a new visit. During the render, so that no request goes out
  // for the new list with the old page count
  if (visit.filtersKey !== filtersKey) {
    setVisit({ filtersKey, pageCount: 1 });
  }
  const { pageCount } = visit;

  // currentData: data would still hold the list of the previous filters
  const {
    currentData: order,
    isFetching: isOrderFetching,
    isError: isOrderError,
    error: orderError,
    refetch: refetchOrder,
  } = useFeedOrderQuery(filters, { refetchOnMountOrArgChange: true });

  const ids = order?.data?.ids;
  const pages = useMemo(() => splitIntoPages(ids ?? []), [ids]);
  const total = ids?.length ?? 0;

  // the last page's state; its cards are rendered by FeedPage, from the same request
  const lastPageIds = pages.at(pageCount - 1);
  const {
    currentData: lastPage,
    isError: isNotesError,
    refetch: refetchNotes,
  } = useNotesQuery(
    lastPageIds && !isOrderFetching && !isOrderError
      ? { ids: lastPageIds }
      : skipToken,
  );

  const loadedPages = pages.slice(0, lastPage ? pageCount : pageCount - 1);
  const hasPages = loadedPages.length > 0;

  const { scrolled, cardsRef } = useFeedScrollCounter({
    scrollRef,
    loadedCount: loadedPages.flat().length,
  });

  // before the paint, so the new visit never shows scrolled down
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [filtersKey]);

  const onStartOver = () => {
    scrollRef.current?.scrollTo({ top: 0 });
    setVisit({ filtersKey, pageCount: 1 });
    void refetchOrder();
  };

  const onSentinelVisible = useCallback(() => {
    // the previous list's sentinel can still report after a filter change
    setVisit((current) =>
      current.filtersKey === filtersKey
        ? { ...current, pageCount: current.pageCount + 1 }
        : current,
    );
  }, [filtersKey]);

  const renderContent = () => {
    if (isOrderError) {
      const status = 'status' in orderError ? orderError.status : undefined;

      if (filters.project !== undefined && status === 403) {
        return (
          <FeedFilterMessage
            icon={LayersIcon}
            title="Project not found"
            onClearFilters={clearFilters}
          />
        );
      }

      // a 400 means an invalid filter in the URL, it would fail again
      const isInvalidFilter = isFiltered && status === 400;

      return (
        <LoadError
          title="Failed to load the feed"
          onRetry={isInvalidFilter ? undefined : () => void refetchOrder()}
          secondButton={
            isFiltered
              ? { label: 'Clear filters', onClick: clearFilters }
              : undefined
          }
        />
      );
    }

    if (order && !isOrderFetching && !total) {
      return isFiltered ? (
        <FeedFilterMessage
          icon={SearchXIcon}
          title="No notes match"
          onClearFilters={clearFilters}
        />
      ) : (
        <FeedEmpty />
      );
    }

    if (isNotesError && !hasPages) {
      return (
        <LoadError
          title="Failed to load the feed"
          onRetry={() => void refetchNotes()}
        />
      );
    }

    if (isOrderFetching || !hasPages) {
      return <FeedSkeleton />;
    }

    return (
      <>
        <div ref={cardsRef} className="flex flex-col gap-3">
          {loadedPages.map((ids) => (
            <FeedPage key={ids[0]} ids={ids} isFiltered={isFiltered} />
          ))}
        </div>
        {!lastPage && !isNotesError && (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        )}
        {!lastPage && isNotesError && (
          <FeedLoadMoreError onRetry={() => void refetchNotes()} />
        )}
        {lastPage && pageCount < pages.length && (
          <FeedSentinel rootRef={scrollRef} onVisible={onSentinelVisible} />
        )}
        {lastPage && pageCount === pages.length && (
          <FeedEnd onStartOver={onStartOver} />
        )}
      </>
    );
  };

  const noteCount =
    order && !isOrderFetching && !isOrderError ? total : undefined;

  // the outer element is the size container and not the scroll area, so a scrollbar
  // that appears can't switch the layout back and forth
  return (
    <div className="@container-size h-full">
      <div ref={scrollRef} className="h-full overflow-y-auto">
        <div className="flex min-h-full justify-center">
          <div className="flex w-full max-w-150 min-w-0 flex-col">
            <header className="sticky top-0 z-10 flex shrink-0 flex-col bg-background/80 px-3 pb-3 backdrop-blur md:px-4">
              <div className="flex h-12 items-center justify-between gap-3 px-1 md:px-0">
                <h1 className="text-lg font-semibold">Feed</h1>
                {hasPages ? (
                  <FeedScrollCounter scrolled={scrolled} total={total} />
                ) : null}
                <FeedFilterSheet
                  feedFilters={feedFilters}
                  noteCount={noteCount}
                />
              </div>
              <NoteInput />
            </header>
            <div className="flex flex-1 flex-col gap-3 px-3 pt-1 pb-3 md:px-4">
              {renderContent()}
            </div>
          </div>
          {/* as tall as the page at most, then it scrolls by itself */}
          <aside
            aria-label="Search and filters"
            className="sticky top-0 hidden max-h-[100cqh] w-75 shrink-0 self-start overflow-y-auto pt-2 pr-4 pb-4 pl-1 @min-[900px]:block"
          >
            <FeedFilterControls
              feedFilters={feedFilters}
              matchCount={isFiltered ? noteCount : undefined}
            />
          </aside>
        </div>
      </div>
    </div>
  );
};
