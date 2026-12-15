import type { NoteTier } from '@later/types';

export interface CheckNoteAccessServiceDto {
  noteId: string;
  userId: string;
}

export interface GetNotesServiceDto {
  ids: string[];
  userId: string;
}

export interface CreateNoteServiceDto {
  content: string;
  userId: string;
  projectId?: string;
}

export interface SetNoteTierServiceDto {
  noteId: string;
  userId: string;
  tier: NoteTier;
}

export interface UpdateNoteServiceDto {
  noteId: string;
  userId: string;
  content: string;
}

export interface DeleteNoteServiceDto {
  noteId: string;
  userId: string;
}

export interface AddNoteToProjectServiceDto {
  noteId: string;
  projectId: string;
  userId: string;
}

export interface RemoveNoteFromProjectServiceDto {
  noteId: string;
  projectId: string;
  userId: string;
}

export type DbNote = {
  id: string;
  createdAt: Date;
  tier: NoteTier;
  textNote: { content: string } | null;
  projects: { project: { id: string; name: string } }[];
};
