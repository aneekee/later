import type {
  GetFeedOrderSuccessResponse,
  MarkNotesSeenSuccessResponse,
} from '@later/types';

import { api } from '@/shared/api/api';

import type { MarkNotesSeenParams } from '../types/feed.types';

export const feedApiEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    // no tags: fetching it again starts a new visit, so only opening the page
    // and "Start over" may do it
    feedOrder: builder.query<GetFeedOrderSuccessResponse, undefined>({
      query: () => ({
        url: 'v1/feed/notes/order',
        method: 'GET',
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
