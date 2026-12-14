import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  CreateNoteSuccessResponse,
  DeleteNoteSuccessResponse,
  SetNoteTierSuccessResponse,
  UpdateNoteSuccessResponse,
} from '@later/types';

import { feedApiEndpoints } from '@/features/feed/api/feed.api';
import { removeFeedItem } from '@/features/feed/utils/feed.utils';
import { baseQueryWithCookies } from '@/shared/api/api';
import type { RootState } from '@/store';

import type {
  CreateNoteParams,
  DeleteNoteParams,
  SetNoteTierParams,
  UpdateNoteParams,
} from '../types/notes.types';

/**
 * Refetching the feed would start a new visit (see feedApi), so these mutations
 * patch the feed cache with updateQueryData, never invalidate or refetch it.
 * Each patch writes only the field it changed: a tier change writes the tier,
 * an edit writes the content, so the two never overwrite each other.
 */
export const notesApi = createApi({
  reducerPath: 'notesApi',
  baseQuery: baseQueryWithCookies,
  endpoints: () => ({}),
});

export const notesApiEndpoints = notesApi.injectEndpoints({
  endpoints: (builder) => ({
    createNote: builder.mutation<CreateNoteSuccessResponse, CreateNoteParams>({
      query: (params) => {
        return {
          url: 'v1/notes',
          method: 'POST',
          body: params.body,
        };
      },
      // no tags and no cache patch: the current visit keeps its list,
      // the note shows in the next one
    }),

    setNoteTier: builder.mutation<
      SetNoteTierSuccessResponse,
      SetNoteTierParams
    >({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}/tier`,
          method: 'PUT',
          body: params.body,
        };
      },
      // no tags: the feed is never refetched, the confirmed tier is patched into the cache,
      // so a remounted card starts from it
      async onQueryStarted(params, api) {
        const { dispatch, queryFulfilled } = api;

        try {
          const { data } = await queryFulfilled;
          const tier = data.data?.tier ?? params.body.tier;

          feedApiEndpoints.util
            .selectCachedArgsForQuery(api.getState() as RootState, 'feedNotes')
            .forEach((args) => {
              dispatch(
                feedApiEndpoints.util.updateQueryData(
                  'feedNotes',
                  args,
                  (draft) => {
                    draft.pages.forEach((page) => {
                      page.data?.items.forEach((item) => {
                        if (item.id === params.noteId) {
                          item.tier = tier;
                        }
                      });
                    });
                  },
                ),
              );
            });
        } catch {
          // the caller reverts and shows the error
        }
      },
    }),

    updateNote: builder.mutation<UpdateNoteSuccessResponse, UpdateNoteParams>({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}`,
          method: 'PATCH',
          body: params.body,
        };
      },
      // no tags: the feed is never refetched, the saved text is patched into the cache.
      // Only the content: the returned tier could be older than a tier change still in flight
      async onQueryStarted(params, api) {
        const { dispatch, queryFulfilled } = api;

        try {
          const { data } = await queryFulfilled;
          const content = data.data?.content ?? params.body.content;

          feedApiEndpoints.util
            .selectCachedArgsForQuery(api.getState() as RootState, 'feedNotes')
            .forEach((args) => {
              dispatch(
                feedApiEndpoints.util.updateQueryData(
                  'feedNotes',
                  args,
                  (draft) => {
                    draft.pages.forEach((page) => {
                      page.data?.items.forEach((item) => {
                        if (item.id === params.noteId) {
                          item.content = content;
                        }
                      });
                    });
                  },
                ),
              );
            });
        } catch {
          // the caller keeps the draft and shows the error
        }
      },
    }),

    deleteNote: builder.mutation<DeleteNoteSuccessResponse, DeleteNoteParams>({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}`,
          method: 'DELETE',
        };
      },
      // no tags: the feed is never refetched, the deleted note is removed from the cache
      async onQueryStarted(params, api) {
        const { dispatch, queryFulfilled } = api;

        try {
          await queryFulfilled;

          feedApiEndpoints.util
            .selectCachedArgsForQuery(api.getState() as RootState, 'feedNotes')
            .forEach((args) => {
              dispatch(
                feedApiEndpoints.util.updateQueryData(
                  'feedNotes',
                  args,
                  (draft) => removeFeedItem(draft.pages, params.noteId),
                ),
              );
            });

          // ids stay, so the positions of the notes don't move
          dispatch(
            feedApiEndpoints.util.updateQueryData(
              'feedOrder',
              undefined,
              (draft) => {
                // an order fetched after the delete doesn't count the note
                if (draft.ids.includes(params.noteId)) {
                  draft.total -= 1;
                }
              },
            ),
          );
        } catch {
          // the caller shows the error
        }
      },
    }),
  }),
});

export const {
  useCreateNoteMutation,
  useSetNoteTierMutation,
  useUpdateNoteMutation,
  useDeleteNoteMutation,
} = notesApiEndpoints;
