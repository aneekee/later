export interface CheckProjectAccessServiceDto {
  projectId: string;
  userId: string;
}

export interface GetProjectsServiceDto {
  userId: string;
}

export interface CreateProjectServiceDto {
  userId: string;
  name: string;
}

export interface UpdateProjectServiceDto {
  projectId: string;
  userId: string;
  name: string;
}

export interface DeleteProjectServiceDto {
  projectId: string;
  userId: string;
  deleteNotes: boolean;
}

export interface GetProjectNotesServiceDto {
  projectId: string;
  userId: string;
}

export type DbProject = {
  id: string;
  name: string;
  createdAt: Date;
  _count: { notes: number };
};
