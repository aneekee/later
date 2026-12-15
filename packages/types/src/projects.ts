import type { NoteEntity } from "./notes";
import type { BaseSuccessResponse } from "./shared";

export type ProjectEntity = {
  id: string;
  name: string;
  createdAt: string;
  noteCount: number;
};

// get projects

export interface GetProjectsSuccessResponse extends BaseSuccessResponse<{
  items: ProjectEntity[];
}> {}

// create project

export interface CreateProjectRequestBody {
  name: string;
}

export interface CreateProjectSuccessResponse extends BaseSuccessResponse<ProjectEntity> {}

// update project

export interface UpdateProjectRequestBody {
  name: string;
}

export interface UpdateProjectSuccessResponse extends BaseSuccessResponse<ProjectEntity> {}

// delete project

export interface DeleteProjectQueryParams {
  deleteNotes?: boolean;
}

export interface DeleteProjectSuccessResponse extends BaseSuccessResponse {}

// get project notes

export interface GetProjectNotesSuccessResponse extends BaseSuccessResponse<{
  project: ProjectEntity;
  items: NoteEntity[];
}> {}
