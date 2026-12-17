import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  GetFeedOrderSuccessResponse,
  GetNotesSuccessResponse,
  MarkNotesSeenSuccessResponse,
} from '@later/types';

import { baseQueryWithCookies } from '@/shared/api/api';

import { FEED_PAGE_SIZE } from '../const/feed.constants';
import type {
  FeedOrderData,
  GetFeedNotesParams,
  MarkNotesSeenParams,
} from '../types/feed.types';

/**
 * A visit keeps one order: feedOrder is fetched when the page opens or the user starts over,
 * and refetching it starts a new visit. feedNotes loads the notes by position, the next page
 * while the end of the cards is on screen; refetching it reloads every loaded page.
 * Never refetch or invalidate them otherwise. The note mutations (notesApi) patch this cache instead.
 */
export const feedApi = createApi({
  reducerPath: 'feedApi',
  baseQuery: baseQueryWithCookies,
  endpoints: () => ({}),
  keepUnusedDataFor: 0,
  refetchOnFocus: false,
  refetchOnReconnect: false,
  refetchOnMountOrArgChange: false,
});

// injected first, feedNotes sends it
const feedSeenApiEndpoints = feedApi.injectEndpoints({
  endpoints: (builder) => ({
    markNotesSeen: builder.mutation<
      MarkNotesSeenSuccessResponse,
      MarkNotesSeenParams
    >({
      query: (params) => {
        return {
          url: 'v1/feed/notes/seen',
          method: 'POST',
          body: params.body,
        };
      },
    }),
  }),
});

export const feedApiEndpoints = feedSeenApiEndpoints.injectEndpoints({
  endpoints: (builder) => ({
    feedOrder: builder.query<FeedOrderData, undefined>({
      query: () => {
        return {
          url: 'v1/feed/notes/order',
          method: 'GET',
        };
      },
      transformResponse: (response: GetFeedOrderSuccessResponse) => {
        const ids = response.data?.ids ?? [];
        return { ids, total: ids.length };
      },
      extraOptions: { afterSaves: true },
    }),

    feedNotes: builder.infiniteQuery<
      GetNotesSuccessResponse,
      GetFeedNotesParams,
      number
    >({
      // keeps all the ids out of the cache key
      serializeQueryArgs: ({ queryArgs }) => ({ visitId: queryArgs.visitId }),
      infiniteQueryOptions: {
        // the page param is an offset into ids, whatever number of notes came back
        initialPageParam: 0,
        getNextPageParam: (
          _lastPage,
          _allPages,
          lastPageParam,
          _allPageParams,
          queryArg,
        ) => {
          const next = lastPageParam + FEED_PAGE_SIZE;
          return next < queryArg.ids.length ? next : undefined;
        },
      },
      query: ({ queryArg, pageParam }) => {
        const queryParams = new URLSearchParams({
          ids: queryArg.ids
            .slice(pageParam, pageParam + FEED_PAGE_SIZE)
            .join(','),
        });

        return {
          url: `v1/notes?${queryParams}`,
          method: 'GET',
        };
      },
      // no afterSaves: the next page's response replaces the loaded pages with a copy made
      // at its start, waiting would only make that copy older
      async onQueryStarted(_params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const ids =
            data.pages.at(-1)?.data?.items.map((item) => item.id) ?? [];

          // the result is ignored: unmarked notes only come back early next time
          if (ids.length) {
            void dispatch(
              feedSeenApiEndpoints.endpoints.markNotesSeen.initiate(
                { body: { ids } },
                { track: false },
              ),
            );
          }
        } catch {
          // the feed shows the error, notes that didn't arrive aren't marked
        }
      },
    }),
  }),
});

export const { useFeedOrderQuery, useFeedNotesInfiniteQuery } =
  feedApiEndpoints;
