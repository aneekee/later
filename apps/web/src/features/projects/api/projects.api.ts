import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  CreateProjectSuccessResponse,
  GetProjectNotesSuccessResponse,
  GetProjectsSuccessResponse,
} from '@later/types';

import { baseQueryWithCookies } from '@/shared/api/api';

import type {
  CreateProjectParams,
  GetProjectNotesParams,
} from '../types/projects.types';

/**
 * The list of projects is requested each time the Projects page or a picker opens,
 * and again when a project is created.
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

// injected first, the mutations patch it
const projectsListApiEndpoints = projectsApi.injectEndpoints({
  endpoints: (builder) => ({
    projects: builder.query<GetProjectsSuccessResponse, undefined>({
      query: () => ({
        url: 'v1/projects',
        method: 'GET',
      }),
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
    }),
  }),
});

export const projectsApiEndpoints = projectsListApiEndpoints.injectEndpoints({
  endpoints: (builder) => ({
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
      // the new project shows at the top without waiting for the list
      async onQueryStarted(_params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const project = data.data;
          if (!project) {
            return;
          }

          dispatch(
            projectsListApiEndpoints.util.updateQueryData(
              'projects',
              undefined,
              (draft) => {
                if (!draft.data?.items.some((item) => item.id === project.id)) {
                  draft.data?.items.unshift(project);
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
  useProjectsQuery,
  useProjectNotesQuery,
  useCreateProjectMutation,
} = projectsApiEndpoints;
