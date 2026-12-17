import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  CreateProjectSuccessResponse,
  DeleteProjectSuccessResponse,
  GetProjectNotesSuccessResponse,
  GetProjectsSuccessResponse,
  UpdateProjectSuccessResponse,
} from '@later/types';

import { baseQueryWithCookies } from '@/shared/api/api';

import type {
  CreateProjectParams,
  DeleteProjectParams,
  GetProjectNotesParams,
  RenameProjectParams,
} from '../types/projects.types';

/**
 * The list of projects is requested each time the Projects page or a picker opens,
 * and again when a project is created, renamed or deleted.
 * A project's notes (projectNotes) are requested each time its page opens, and nothing is kept
 * after it closes. Never refetch or invalidate them otherwise, it would reorder the page under
 * the reader. The note mutations (notesApi) patch them instead.
 */
export const projectsApi = createApi({
  reducerPath: 'projectsApi',
  baseQuery: baseQueryWithCookies,
  tagTypes: ['Projects'],
  endpoints: () => ({}),
  keepUnusedDataFor: 0,
  refetchOnMountOrArgChange: true,
});

export const projectsApiEndpoints = projectsApi.injectEndpoints({
  endpoints: (builder) => ({
    projects: builder.query<GetProjectsSuccessResponse, undefined>({
      query: () => ({
        url: 'v1/projects',
        method: 'GET',
      }),
      extraOptions: { afterSaves: true },
      providesTags: ['Projects'],
    }),

    // no tags: only the page's opening and its retry button request it
    projectNotes: builder.query<
      GetProjectNotesSuccessResponse,
      GetProjectNotesParams
    >({
      query: (params) => ({
        url: `v1/projects/${encodeURIComponent(params.projectId)}/notes`,
        method: 'GET',
      }),
      extraOptions: { afterSaves: true },
    }),

    createProject: builder.mutation<
      CreateProjectSuccessResponse,
      CreateProjectParams
    >({
      query: (params) => ({
        url: 'v1/projects',
        method: 'POST',
        body: params.body,
      }),
      invalidatesTags: (result) => (result ? ['Projects'] : []),
    }),

    // the page's header holds the new name itself
    renameProject: builder.mutation<
      UpdateProjectSuccessResponse,
      RenameProjectParams
    >({
      query: (params) => ({
        url: `v1/projects/${params.projectId}`,
        method: 'PATCH',
        body: params.body,
      }),
      invalidatesTags: (result) => (result ? ['Projects'] : []),
    }),

    // the caller leaves the project's page, its notes are dropped with it
    deleteProject: builder.mutation<
      DeleteProjectSuccessResponse,
      DeleteProjectParams
    >({
      query: ({ projectId, body }) => ({
        url: `v1/projects/${projectId}`,
        method: 'DELETE',
        body,
      }),
      invalidatesTags: (result) => (result ? ['Projects'] : []),
    }),
  }),
});

export const {
  useProjectsQuery,
  useProjectNotesQuery,
  useCreateProjectMutation,
  useRenameProjectMutation,
  useDeleteProjectMutation,
} = projectsApiEndpoints;
