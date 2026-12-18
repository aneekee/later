import { Prisma } from 'generated/prisma/client';

import { NoteEntity } from '@later/types';

import { DbNote } from './notes.types';

/**
 * The fields mapToNoteEntity needs
 */
export const NOTE_SELECT = {
  id: true,
  createdAt: true,
  tier: true,
  textNote: { select: { content: true } },
  projects: {
    select: { project: { select: { id: true, name: true } } },
    // in the order the note was added to them
    orderBy: [{ createdAt: 'asc' }, { projectId: 'asc' }],
  },
} satisfies Prisma.NoteSelect;

export function mapToNoteEntity(note: DbNote): NoteEntity {
  return {
    id: note.id,
    content: note.textNote?.content ?? '',
    createdAt: note.createdAt.toISOString(),
    tier: note.tier,
    projects: note.projects.map(({ project }) => ({
      id: project.id,
      name: project.name,
    })),
  };
}
