import type {
  GetFeedOrderSuccessResponse,
  MarkNotesSeenSuccessResponse,
} from '@later/types';

import { api } from '@/shared/api/api';

import type { FeedFilters, MarkNotesSeenParams } from '../types/feed.types';

export const feedApiEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    // no tags: fetching it again starts a new visit, so only opening the page,
    // a filter change, "Start over" and the retry button may do it
    feedOrder: builder.query<GetFeedOrderSuccessResponse, FeedFilters>({
      query: (filters) => ({
        url: 'v1/feed/notes/order',
        method: 'GET',
        params: filters,
      }),
    }),

    markNotesSeen: builder.mutation<
      MarkNotesSeenSuccessResponse,
      MarkNotesSeenParams
    >({
      query: (params) => ({
        url: 'v1/feed/notes/seen',
        method: 'POST',
        body: params.body,
      }),
    }),
  }),
});

export const { useFeedOrderQuery, useMarkNotesSeenMutation } = feedApiEndpoints;
