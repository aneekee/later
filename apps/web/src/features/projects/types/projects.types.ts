import type {
  CreateProjectRequestBody,
  UpdateProjectRequestBody,
} from '@later/types';

export interface GetProjectNotesParams {
  projectId: string;
}

export interface CreateProjectParams {
  body: CreateProjectRequestBody;
}

export interface RenameProjectParams {
  projectId: string;
  body: UpdateProjectRequestBody;
}

export interface DeleteProjectParams {
  projectId: string;
  deleteNotes: boolean;
}
