import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { QueryStatus } from '@reduxjs/toolkit/query';

import type { RootState } from '@/store';

// the part of a mutation's onQueryStarted argument that patching a cache needs
export interface PatchApi {
  dispatch: ThunkDispatch<RootState, unknown, UnknownAction>;
  getState: () => unknown;
}

type Patch<Draft> = (draft: Draft) => void;

interface CacheEntry {
  status: QueryStatus;
  requestId?: string;
}

// the part of onQueryStarted's second argument that's used here
interface QueryRequest<Draft> {
  requestId: string;
  queryFulfilled: Promise<unknown>;
  getCacheEntry: () => CacheEntry;
  updateCachedData: (patch: Patch<Draft>) => unknown;
}

/**
 * Keeps saved changes from being lost while their query loads. A request that was already
 * running when a change was saved may have read the old data, and its response replaces
 * what was patched meanwhile. So the request keeps these patches, in the order of the saves,
 * and repeats them on its own response. A failed request drops them: the next one starts
 * after the saves, so it reads them.
 */
export const createPatchReplay = <Draft>() => {
  const patchesByRequestId = new Map<string, Patch<Draft>[]>();

  return {
    /** Call it with every patch of the query's cache, it does nothing unless a request is running */
    keep: (entry: CacheEntry, patch: Patch<Draft>) => {
      if (entry.status === QueryStatus.pending && entry.requestId) {
        patchesByRequestId.get(entry.requestId)?.push(patch);
      }
    },

    /** Call it from the query's onQueryStarted */
    replay: async ({
      requestId,
      queryFulfilled,
      getCacheEntry,
      updateCachedData,
    }: QueryRequest<Draft>) => {
      const patches: Patch<Draft>[] = [];
      patchesByRequestId.set(requestId, patches);

      try {
        await queryFulfilled;
        // the page was closed and opened again meanwhile: the response is ignored,
        // the cache belongs to a later request
        if (getCacheEntry().requestId === requestId) {
          patches.forEach((patch) => updateCachedData(patch));
        }
      } catch {
        // the page shows the error
      } finally {
        patchesByRequestId.delete(requestId);
      }
    },
  };
};
