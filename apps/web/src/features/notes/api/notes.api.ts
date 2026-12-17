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
  CreateNoteParams,
  DeleteNoteParams,
  SetNoteProjectParams,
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
  { dispatch, getState }: MutationApi,
  change: (items: NoteEntity[]) => void,
) => {
  const state = getState() as RootState;

  feedApiEndpoints.util
    .selectCachedArgsForQuery(state, 'feedNotes')
    .forEach((args) => {
      dispatch(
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
      dispatch(
        projectsApiEndpoints.util.updateQueryData(
          'projectNotes',
          args,
          ({ data }) => {
            if (data) {
              change(data.items);
            }
          },
        ),
      );
    });
};

/** Puts the note in the project, as the last one, or takes it out in every loaded list */
const patchNoteProject = (
  api: MutationApi,
  { noteId, project, isTicked }: SetNoteProjectParams,
) => {
  patchLoadedNotes(api, (items) => {
    const note = items.find(({ id }) => id === noteId);
    if (!note) {
      return;
    }

    note.projects = note.projects.filter(({ id }) => id !== project.id);
    if (isTicked) {
      note.projects.push(project);
    }
  });
};

/**
 * Refetching the feed would start a new visit (see feedApi), and refetching a project's
 * notes would reorder its page, so these mutations never invalidate or refetch them.
 * A card holds its note's tier and text itself while it's on the page, so saving them
 * patches nothing. Its projects and the list of notes live in the cache and are patched.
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
      async onQueryStarted(params, api) {
        const { projectId } = params.body;
        if (projectId === undefined) {
          return;
        }

        try {
          const { data } = await api.queryFulfilled;
          const note = data.data;
          if (!note) {
            return;
          }

          api.dispatch(
            projectsApiEndpoints.util.updateQueryData(
              'projectNotes',
              { projectId },
              ({ data }) => {
                if (!data?.items.some((item) => item.id === note.id)) {
                  data?.items.unshift(note);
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
    }),

    updateNote: builder.mutation<UpdateNoteSuccessResponse, UpdateNoteParams>({
      query: (params) => {
        return {
          url: `v1/notes/${params.noteId}`,
          method: 'PATCH',
          body: params.body,
        };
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
        try {
          await api.queryFulfilled;

          patchLoadedNotes(api, (items) => {
            const index = items.findIndex((item) => item.id === params.noteId);
            if (index !== -1) {
              items.splice(index, 1);
            }
          });

          // ids stay, so the positions of the notes don't move
          api.dispatch(
            feedApiEndpoints.util.updateQueryData(
              'feedOrder',
              undefined,
              (draft) => {
                // an order read after the delete doesn't count the note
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

    setNoteProject: builder.mutation<
      AddNoteToProjectSuccessResponse | RemoveNoteFromProjectSuccessResponse,
      SetNoteProjectParams
    >({
      query: ({ noteId, project, isTicked }) => {
        return {
          url: `v1/notes/${noteId}/projects/${project.id}`,
          method: isTicked ? 'PUT' : 'DELETE',
        };
      },
      // shown at once. A failure reverts only this project, the caller shows the error
      async onQueryStarted(params, api) {
        patchNoteProject(api, params);

        try {
          await api.queryFulfilled;
        } catch {
          patchNoteProject(api, { ...params, isTicked: !params.isTicked });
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
  useSetNoteProjectMutation,
} = notesApiEndpoints;
