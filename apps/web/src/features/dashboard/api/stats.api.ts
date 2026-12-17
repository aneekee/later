import type { GetNotesTotalsSuccessResponse } from '@later/types';

import { api } from '@/shared/api/api';

export const statsApiEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    notesTotals: builder.query<GetNotesTotalsSuccessResponse, void>({
      query: () => ({
        method: 'GET',
        url: 'v1/stats/notes/totals',
      }),
      providesTags: ['NotesTotals'],
    }),
  }),
});

export const { useNotesTotalsQuery } = statsApiEndpoints;
