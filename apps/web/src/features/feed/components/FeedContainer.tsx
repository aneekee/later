import { skipToken } from '@reduxjs/toolkit/query/react';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useNotesQuery } from '@/features/notes/api/notes.api';
import { NoteInput } from '@/features/notes/components/NoteInput';
import { LoadError } from '@/shared/components/LoadError';
import { Spinner } from '@/shared/components/ui/spinner';

import { useFeedOrderQuery } from '../api/feed.api';
import { FEED_PAGE_SIZE } from '../const/feed.constants';
import { useFeedScrollCounter } from '../hooks/useFeedScrollCounter';
import { FeedEmpty } from './FeedEmpty';
import { FeedEnd } from './FeedEnd';
import { FeedLoadMoreError } from './FeedLoadMoreError';
import { FeedPage } from './FeedPage';
import { FeedScrollCounter } from './FeedScrollCounter';
import { FeedSentinel } from './FeedSentinel';
import { FeedSkeleton } from './FeedSkeleton';

const splitIntoPages = (ids: string[]) =>
  Array.from({ length: Math.ceil(ids.length / FEED_PAGE_SIZE) }, (_, i) =>
    ids.slice(i * FEED_PAGE_SIZE, (i + 1) * FEED_PAGE_SIZE),
  );

export const FeedContainer = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  // the pages requested in this visit
  const [pageCount, setPageCount] = useState(1);

  const {
    data: order,
    isFetching: isOrderFetching,
    isError: isOrderError,
    refetch: refetchOrder,
  } = useFeedOrderQuery(undefined);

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

  const onStartOver = () => {
    scrollRef.current?.scrollTo({ top: 0 });
    setPageCount(1);
    void refetchOrder();
  };

  const onSentinelVisible = useCallback(() => {
    setPageCount((count) => count + 1);
  }, []);

  const renderContent = () => {
    if (isOrderError) {
      return (
        <LoadError
          title="Failed to load the feed"
          onRetry={() => void refetchOrder()}
        />
      );
    }

    if (order && !isOrderFetching && !total) {
      return <FeedEmpty />;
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
            <FeedPage key={ids[0]} ids={ids} />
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

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-150 flex-col">
        <header className="sticky top-0 z-10 flex shrink-0 flex-col bg-background/80 px-3 pb-3 backdrop-blur md:px-4">
          <div className="flex h-12 items-center justify-between gap-3 px-1 md:px-0">
            <h1 className="text-lg font-semibold">Feed</h1>
            {hasPages ? (
              <FeedScrollCounter scrolled={scrolled} total={total} />
            ) : null}
          </div>
          <NoteInput />
        </header>
        <div className="flex flex-1 flex-col gap-3 px-3 pt-1 pb-3 md:px-4">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};
