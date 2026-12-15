import type { BaseSuccessResponse } from "./shared";

/**
 * A note's grade, S is the highest. Each app keeps a Record<NoteTier, …>,
 * so adding a tier fails type checks until both apps handle it
 */
export type NoteTier = "S" | "A" | "B" | "C" | "D";

// a project a note is in
export type NoteProjectEntity = {
  id: string;
  name: string;
};

export type NoteEntity = {
  id: string;
  content: string;
  createdAt: string;
  tier: NoteTier;
  // in the order the note was added to them
  projects: NoteProjectEntity[];
};

// get notes

export interface GetNotesQueryParams {
  ids: string[];
}

export interface GetNotesSuccessResponse extends BaseSuccessResponse<{
  items: NoteEntity[];
}> {}

// create note

export interface CreateNoteRequestBody {
  content: string;
  projectId?: string;
}

export interface CreateNoteSuccessResponse extends BaseSuccessResponse<NoteEntity> {}

// set note tier

export interface SetNoteTierRequestBody {
  tier: NoteTier;
}

export type NoteTierEntity = {
  id: string;
  tier: NoteTier;
};

export interface SetNoteTierSuccessResponse extends BaseSuccessResponse<NoteTierEntity> {}

// update note

export interface UpdateNoteRequestBody {
  content: string;
}

export interface UpdateNoteSuccessResponse extends BaseSuccessResponse<NoteEntity> {}

// delete note

export interface DeleteNoteSuccessResponse extends BaseSuccessResponse {}

// add note to project

export interface AddNoteToProjectSuccessResponse extends BaseSuccessResponse {}

// remove note from project

export interface RemoveNoteFromProjectSuccessResponse extends BaseSuccessResponse {}
