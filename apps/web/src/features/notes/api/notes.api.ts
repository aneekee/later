import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  AddNoteToProjectSuccessResponse,
  CreateNoteSuccessResponse,
  DeleteNoteSuccessResponse,
  NoteEntity,
  RemoveNoteFromProjectSuccessResponse,
  SetNoteTierSuccessResponse,
  UpdateNoteSuccessResponse,
} from '@later/types';

import { feedApiEndpoints } from '@/features/feed/api/feed.api';
import { projectsApiEndpoints } from '@/features/projects/api/projects.api';
import { baseQueryWithCookies } from '@/shared/api/api';
import type { RootState } from '@/store';

import type {
  AddNoteToProjectParams,
  CreateNoteParams,
  DeleteNoteParams,
  RemoveNoteFromProjectParams,
  SetNoteTierParams,
  UpdateNoteParams,
} from '../types/notes.types';

interface MutationApi {
  dispatch: ThunkDispatch<RootState, unknown, UnknownAction>;
  getState: () => unknown;
}

/**
 * Runs a change on the notes of every loaded list, the feed's pages (feedNotes) and
 * a project's notes (projectNotes), mutates the cache drafts
 */
const patchLoadedNotes = (
  api: MutationApi,
  change: (items: NoteEntity[]) => void,
) => {
  const state = api.getState() as RootState;

  feedApiEndpoints.util
    .selectCachedArgsForQuery(state, 'feedNotes')
    .forEach((args) => {
      api.dispatch(
        feedApiEndpoints.util.updateQueryData('feedNotes', args, (draft) => {
          draft.pages.forEach((page) => {
            if (page.data) {
              change(page.data.items);
            }
          });
        }),
      );
    });

  projectsApiEndpoints.util
    .selectCachedArgsForQuery(state, 'projectNotes')
    .forEach((args) => {
      api.dispatch(
        projectsApiEndpoints.util.updateQueryData(
          'projectNotes',
          args,
          (draft) => {
            if (draft.data) {
              change(draft.data.items);
            }
          },
        ),
      );
    });
};

/**
 * Refetching the feed would start a new visit (see feedApi), and refetching a project's
 * notes would reorder its page, so these mutations patch both caches with updateQueryData,
 * never invalidate or refetch them.
 * Each patch writes only the field it changed: a tier change writes the tier,
 * an edit writes the content, a project change writes one entry of the projects,
 * so they never overwrite each other.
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
      // no tags. The feed isn't patched: the current visit keeps its list, the note shows
      // in the next one. On its project's page the note goes to the top
      async onQueryStarted(params, { dispatch, queryFulfilled }) {
        const { projectId } = params.body;
        if (projectId === undefined) {
          return;
        }

        try {
          const { data } = await queryFulfilled;
          const note = data.data;
          if (!note) {
            return;
          }

          dispatch(
            projectsApiEndpoints.util.updateQueryData(
              'projectNotes',
              { projectId },
              (draft) => {
                if (!draft.data?.items.some((item) => item.id === note.id)) {
                  draft.data?.items.unshift(note);
                }
              },
            ),
          );
        } catch {
          // the caller keeps the text and shows the error
        }
      },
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
      // no tags: the lists are never refetched, the confirmed tier is patched into the cache,
      // so a remounted card starts from it
      async onQueryStarted(params, api) {
        try {
          const { data } = await api.queryFulfilled;
          const tier = data.data?.tier ?? params.body.tier;

          patchLoadedNotes(api, (items) => {
            items.forEach((item) => {
              if (item.id === params.noteId) {
                item.tier = tier;
              }
            });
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
      // no tags: the lists are never refetched, the saved text is patched into the cache.
      // Only the content: the returned tier and projects could be older than a change still in flight
      async onQueryStarted(params, api) {
        try {
          const { data } = await api.queryFulfilled;
          const content = data.data?.content ?? params.body.content;

          patchLoadedNotes(api, (items) => {
            items.forEach((item) => {
              if (item.id === params.noteId) {
                item.content = content;
              }
            });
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
      // no tags: the lists are never refetched, the deleted note is removed from the cache
      async onQueryStarted(params, api) {
        const { dispatch, queryFulfilled } = api;

        try {
          await queryFulfilled;

          patchLoadedNotes(api, (items) => {
            const index = items.findIndex((item) => item.id === params.noteId);
            if (index !== -1) {
              items.splice(index, 1);
            }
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

    addNoteToProject: builder.mutation<
      AddNoteToProjectSuccessResponse,
      AddNoteToProjectParams
    >({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}/projects/${params.project.id}`,
          method: 'PUT',
        };
      },
      // no tags: the lists are never refetched, the project is patched into the cache,
      // last, as the API returns it
      async onQueryStarted(params, api) {
        try {
          await api.queryFulfilled;

          patchLoadedNotes(api, (items) => {
            items.forEach((item) => {
              if (
                item.id === params.noteId &&
                !item.projects.some(({ id }) => id === params.project.id)
              ) {
                item.projects.push(params.project);
              }
            });
          });
        } catch {
          // the caller reverts and shows the error
        }
      },
    }),

    removeNoteFromProject: builder.mutation<
      RemoveNoteFromProjectSuccessResponse,
      RemoveNoteFromProjectParams
    >({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}/projects/${params.projectId}`,
          method: 'DELETE',
        };
      },
      // no tags: the lists are never refetched, the project is removed from the note in the cache
      async onQueryStarted(params, api) {
        try {
          await api.queryFulfilled;

          patchLoadedNotes(api, (items) => {
            items.forEach((item) => {
              if (item.id === params.noteId) {
                item.projects = item.projects.filter(
                  ({ id }) => id !== params.projectId,
                );
              }
            });
          });
        } catch {
          // the caller reverts and shows the error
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
  useAddNoteToProjectMutation,
  useRemoveNoteFromProjectMutation,
} = notesApiEndpoints;
