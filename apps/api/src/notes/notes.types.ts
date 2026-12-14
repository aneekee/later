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

export type DbNote = {
  id: string;
  createdAt: Date;
  tier: NoteTier;
  textNote: { content: string } | null;
};
