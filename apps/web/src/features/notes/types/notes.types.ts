import type { RefObject } from 'react';

import type {
  CreateNoteRequestBody,
  NoteProjectEntity,
  SetNoteTierRequestBody,
  UpdateNoteRequestBody,
} from '@later/types';

export interface CreateNoteParams {
  body: CreateNoteRequestBody;
}

export interface SetNoteTierParams {
  noteId: string;
  body: SetNoteTierRequestBody;
}

export interface UpdateNoteParams {
  noteId: string;
  body: UpdateNoteRequestBody;
}

export interface DeleteNoteParams {
  noteId: string;
}

export interface AddNoteToProjectParams {
  noteId: string;
  // the name too, for the loaded lists
  project: NoteProjectEntity;
}

export interface RemoveNoteFromProjectParams {
  noteId: string;
  projectId: string;
}

// the user's latest choice for one project, shown over the cached projects
export interface NoteProjectChoice {
  project: NoteProjectEntity;
  isTicked: boolean;
  isSaved: boolean;
}

// what useNoteEditor gives NoteEditor
export interface NoteEditorProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  draft: string;
  isSaving: boolean;
  canSave: boolean;
  onDraftChange: (draft: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export interface NoteTierStyle {
  light: string;
  dark: string;
  glow?: boolean;
}
