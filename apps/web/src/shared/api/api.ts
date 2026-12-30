import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { Mutex } from 'async-mutex';

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_BASE_URL as string,
  credentials: 'include',
});

const mutex = new Mutex();

const baseQueryWithCookies: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api) => {
  await mutex.waitForUnlock();

  let result = await baseQuery(args, api, {});
  if (result.error?.status === 401 || result.error?.status === 403) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        // a signal of its own: other requests wait for the refresh too, so it goes on
        // when the request that started it is cancelled
        const refreshResult = await baseQuery(
          { url: 'v1/auth/refresh', method: 'POST' },
          { ...api, signal: new AbortController().signal },
          {},
        );

        if (refreshResult.data) {
          result = await baseQuery(args, api, {});
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, {});
    }
  }

  return result;
};

/**
 * The one API of the app: tags work only within one createApi. Each feature adds its
 * endpoints with injectEndpoints. Nothing is kept after its page closes,
 * so each opening requests the data again
 */
export const api = createApi({
  baseQuery: baseQueryWithCookies,
  tagTypes: ['Auth', 'NotesTotals', 'Notes', 'ProjectNotes', 'Projects'],
  endpoints: () => ({}),
  keepUnusedDataFor: 0,
});
