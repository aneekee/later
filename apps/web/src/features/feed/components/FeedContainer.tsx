import { skipToken } from '@reduxjs/toolkit/query/react';
import { useCallback, useMemo, useRef } from 'react';

import { NoteCard } from '@/features/notes/components/NoteCard';
import { NoteInput } from '@/features/notes/components/NoteInput';
import { LoadError } from '@/shared/components/LoadError';
import { Spinner } from '@/shared/components/ui/spinner';

import { useFeedNotesInfiniteQuery, useFeedOrderQuery } from '../api/feed.api';
import { useFeedScrollCounter } from '../hooks/useFeedScrollCounter';
import { FeedEmpty } from './FeedEmpty';
import { FeedEnd } from './FeedEnd';
import { FeedLoadMoreError } from './FeedLoadMoreError';
import { FeedScrollCounter } from './FeedScrollCounter';
import { FeedSentinel } from './FeedSentinel';
import { FeedSkeleton } from './FeedSkeleton';

export const FeedContainer = () => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const {
    data: order,
    fulfilledTimeStamp,
    isFetching: isOrderFetching,
    isError: isOrderError,
    refetch: refetchOrder,
  } = useFeedOrderQuery(undefined);

  const canLoadNotes = !!order?.ids.length && !isOrderFetching && !isOrderError;

  // currentData, as data keeps the previous visit's notes while the new ones load
  const {
    currentData: notes,
    isError: isNotesError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch: refetchNotes,
  } = useFeedNotesInfiniteQuery(
    canLoadNotes
      ? // each fetched order is a new visit
        { visitId: fulfilledTimeStamp ?? 0, ids: order.ids }
      : skipToken,
  );

  const items = useMemo(
    () => notes?.pages.flatMap((page) => page.data?.items ?? []) ?? [],
    [notes],
  );

  const pageCount = notes?.pages.length ?? 0;
  const hasPages = pageCount > 0;
  const total = order?.total ?? 0;
  const isLoading =
    isOrderFetching || (canLoadNotes && !hasPages && !isNotesError);

  const { scrolled, cardsRef } = useFeedScrollCounter({ scrollRef });

  // the loaded pages are never refetched, so an error with pages is a next page error
  const isFetchNextPageError = isNotesError && hasPages;

  const onStartOver = () => {
    scrollRef.current?.scrollTo({ top: 0 });
    void refetchOrder();
  };

  // one request at a time; a failed page is retried by the button only
  const onSentinelVisible = useCallback(() => {
    if (hasNextPage && !isFetching && !isFetchNextPageError) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  const renderContent = () => {
    if (isOrderError) {
      return (
        <LoadError
          title="Failed to load the feed"
          onRetry={() => void refetchOrder()}
        />
      );
    }

    if (isLoading) {
      return <FeedSkeleton />;
    }

    // refetch is safe only while no pages are loaded, it requests the same notes
    if (isNotesError && !hasPages) {
      return (
        <LoadError
          title="Failed to load the feed"
          onRetry={() => void refetchNotes()}
        />
      );
    }

    // all loaded notes may be deleted while more exist, keep loading then
    if (!items.length && !hasNextPage) {
      return <FeedEmpty />;
    }

    return (
      <>
        <div ref={cardsRef} className="flex flex-col gap-3">
          {items.map((item) => (
            <NoteCard key={item.id} item={item} />
          ))}
        </div>
        {isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        )}
        {isFetchNextPageError && (
          <FeedLoadMoreError onRetry={() => void fetchNextPage()} />
        )}
        {!hasNextPage && <FeedEnd onStartOver={onStartOver} />}
        <FeedSentinel
          rootRef={scrollRef}
          pageCount={pageCount}
          onVisible={onSentinelVisible}
        />
      </>
    );
  };

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-150 flex-col">
        <header className="sticky top-0 z-10 flex shrink-0 flex-col bg-background/80 px-3 pb-3 backdrop-blur md:px-4">
          <div className="flex h-12 items-center justify-between gap-3 px-1 md:px-0">
            <h1 className="text-lg font-semibold">Feed</h1>
            {hasPages && total > 0 ? (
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
