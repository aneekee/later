import { createApi } from '@reduxjs/toolkit/query/react';

import type {
  CreateProjectSuccessResponse,
  DeleteProjectSuccessResponse,
  GetProjectNotesSuccessResponse,
  GetProjectsSuccessResponse,
  UpdateProjectSuccessResponse,
} from '@later/types';

import { baseQueryWithCookies } from '@/shared/api/api';
import { createPatchReplay, type PatchApi } from '@/shared/api/patchReplay';
import type { RootState } from '@/store';

import type {
  CreateProjectParams,
  DeleteProjectParams,
  GetProjectNotesParams,
  RenameProjectParams,
} from '../types/projects.types';

const projectNotesReplay = createPatchReplay<GetProjectNotesSuccessResponse>();

/**
 * The list of projects is requested each time the Projects page or a picker opens,
 * and again when a project is created, renamed or deleted.
 * A project's notes (projectNotes) are requested each time its page opens, and nothing is kept
 * after it closes. Never refetch or invalidate them otherwise, it would reorder the page under
 * the reader. The note mutations (notesApi) and the rename patch them instead, through patchProjectNotes.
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
      onQueryStarted: (_params, api) => projectNotesReplay.replay(api),
    }),
  }),
});

/** Patches every loaded project with its notes, and one that is loading once it arrives */
export const patchProjectNotes = (
  { dispatch, getState }: PatchApi,
  patch: (draft: GetProjectNotesSuccessResponse) => void,
) => {
  const { endpoints, util } = projectsListApiEndpoints;
  const state = getState() as RootState;

  util.selectCachedArgsForQuery(state, 'projectNotes').forEach((args) => {
    dispatch(util.updateQueryData('projectNotes', args, patch));
    projectNotesReplay.keep(endpoints.projectNotes.select(args)(state), patch);
  });
};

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
      // only the name: the loaded page keeps its notes and their order
      async onQueryStarted({ projectId }, api) {
        try {
          const { data } = await api.queryFulfilled;
          const name = data.data?.name;
          if (name === undefined) {
            return;
          }

          patchProjectNotes(api, ({ data }) => {
            if (data?.project.id === projectId) {
              data.project.name = name;
            }
          });
        } catch {
          // the caller keeps the text and shows the error
        }
      },
    }),

    // the caller leaves the project's page, its notes are dropped with it
    deleteProject: builder.mutation<
      DeleteProjectSuccessResponse,
      DeleteProjectParams
    >({
      query: ({ projectId, deleteNotes }) => ({
        url: `v1/projects/${projectId}`,
        method: 'DELETE',
        params: { deleteNotes },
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
