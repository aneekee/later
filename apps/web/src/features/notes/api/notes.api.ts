import type {
  AddNoteToProjectSuccessResponse,
  CreateNoteSuccessResponse,
  DeleteNoteSuccessResponse,
  GetNotesSuccessResponse,
  RemoveNoteFromProjectSuccessResponse,
  SetNoteTierSuccessResponse,
  UpdateNoteSuccessResponse,
} from '@later/types';

import { api } from '@/shared/api/api';

import type {
  CreateNoteParams,
  DeleteNoteParams,
  GetNotesParams,
  SetNoteProjectParams,
  SetNoteTierParams,
  UpdateNoteParams,
} from '../types/notes.types';

export const notesApiEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    // one page of the feed. A tag per note, so a change of a note requests only its page again
    notes: builder.query<GetNotesSuccessResponse, GetNotesParams>({
      query: ({ ids }) => ({
        url: `v1/notes?${new URLSearchParams({ ids: ids.join(',') })}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, { ids }) =>
        ids.map((id) => ({ type: 'Notes', id })),
    }),

    createNote: builder.mutation<CreateNoteSuccessResponse, CreateNoteParams>({
      query: (params) => ({
        url: 'v1/notes',
        method: 'POST',
        body: params.body,
      }),
      invalidatesTags: ['ProjectNotes'],
    }),

    // no tags: a card holds its note's tier and text itself while it's on the page
    setNoteTier: builder.mutation<
      SetNoteTierSuccessResponse,
      SetNoteTierParams
    >({
      query: (params) => ({
        url: `v1/notes/${params.noteId}/tier`,
        method: 'PUT',
        body: params.body,
      }),
    }),

    updateNote: builder.mutation<UpdateNoteSuccessResponse, UpdateNoteParams>({
      query: (params) => ({
        url: `v1/notes/${params.noteId}`,
        method: 'PATCH',
        body: params.body,
      }),
    }),

    deleteNote: builder.mutation<DeleteNoteSuccessResponse, DeleteNoteParams>({
      query: (params) => ({
        url: `v1/notes/${params.noteId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { noteId }) => [
        { type: 'Notes', id: noteId },
        'ProjectNotes',
      ],
    }),

    setNoteProject: builder.mutation<
      AddNoteToProjectSuccessResponse | RemoveNoteFromProjectSuccessResponse,
      SetNoteProjectParams
    >({
      query: ({ noteId, projectId, isTicked }) => ({
        url: `v1/notes/${noteId}/projects/${projectId}`,
        method: isTicked ? 'PUT' : 'DELETE',
      }),
      invalidatesTags: (_result, _error, { noteId }) => [
        { type: 'Notes', id: noteId },
        'ProjectNotes',
      ],
    }),
  }),
});

export const {
  useNotesQuery,
  useCreateNoteMutation,
  useSetNoteTierMutation,
  useUpdateNoteMutation,
  useDeleteNoteMutation,
  useSetNoteProjectMutation,
} = notesApiEndpoints;
