import type { CreateProjectRequestBody } from '@later/types';

export interface GetProjectNotesParams {
  projectId: string;
}

export interface CreateProjectParams {
  body: CreateProjectRequestBody;
}
