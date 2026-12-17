import {
  fetchBaseQuery,
  type BaseQueryApi,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query';
import { Mutex } from 'async-mutex';

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_BASE_URL as string,
  credentials: 'include',
});

const mutex = new Mutex();

interface ExtraOptions {
  // send the request only after the mutations that are running now
  afterSaves?: boolean;
}

const send = async (args: string | FetchArgs, api: BaseQueryApi) => {
  await mutex.waitForUnlock();

  let result = await baseQuery(args, api, {});
  if (result.error?.status === 401 || result.error?.status === 403) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await baseQuery(
          { url: 'v1/auth/refresh', method: 'POST' },
          api,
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

const runningSaves = new Set<Promise<unknown>>();

/**
 * A page that opens while a change is being saved would read the old data. Its queries
 * set extraOptions: { afterSaves: true } to wait for the running mutations of every api
 */
export const baseQueryWithCookies: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  ExtraOptions | undefined
> = async (args, api, extraOptions) => {
  if (extraOptions?.afterSaves) {
    await Promise.allSettled(runningSaves);
  }

  const request = send(args, api);
  if (api.type === 'mutation') {
    runningSaves.add(request);
    void request.finally(() => runningSaves.delete(request));
  }

  return request;
};
