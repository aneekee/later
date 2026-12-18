import type {
  CreateProjectSuccessResponse,
  DeleteProjectSuccessResponse,
  GetProjectNotesSuccessResponse,
  GetProjectsSuccessResponse,
  UpdateProjectSuccessResponse,
} from '@later/types';

import { api } from '@/shared/api/api';

import type {
  CreateProjectParams,
  DeleteProjectParams,
  GetProjectNotesParams,
  RenameProjectParams,
} from '../types/projects.types';

export const projectsApiEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    projects: builder.query<GetProjectsSuccessResponse, undefined>({
      query: () => ({
        url: 'v1/projects',
        method: 'GET',
      }),
      providesTags: ['Projects'],
    }),

    projectNotes: builder.query<
      GetProjectNotesSuccessResponse,
      GetProjectNotesParams
    >({
      query: (params) => ({
        url: `v1/projects/${encodeURIComponent(params.projectId)}/notes`,
        method: 'GET',
      }),
      providesTags: ['ProjectNotes'],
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
      invalidatesTags: ['Projects'],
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
      invalidatesTags: ['Projects'],
    }),

    // not ProjectNotes: the caller leaves the project's page
    deleteProject: builder.mutation<
      DeleteProjectSuccessResponse,
      DeleteProjectParams
    >({
      query: ({ projectId, deleteNotes }) => ({
        url: `v1/projects/${projectId}`,
        method: 'DELETE',
        params: { deleteNotes },
      }),
      invalidatesTags: ['Projects'],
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
