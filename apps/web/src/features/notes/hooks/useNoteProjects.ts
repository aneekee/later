import { useRef } from 'react';

import type { NoteProjectEntity } from '@later/types';

import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useSetNoteProjectMutation } from '../api/notes.api';

/**
 * Puts a note in a project or takes it out. The mutation shows the change at once and
 * reverts it on failure. While a project is being saved, another click on it is ignored;
 * different projects don't wait for each other.
 */
export const useNoteProjects = (noteId: string) => {
  const savingIdsRef = useRef(new Set<string>());

  const [setNoteProject] = useSetNoteProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  return async (project: NoteProjectEntity, isTicked: boolean) => {
    if (savingIdsRef.current.has(project.id)) {
      return;
    }

    savingIdsRef.current.add(project.id);
    try {
      await setNoteProject({ noteId, project, isTicked }).unwrap();
    } catch (e) {
      console.error('Change note projects error:', e);
      displayErrorToast(e, "Couldn't change the note's projects");
    } finally {
      savingIdsRef.current.delete(project.id);
    }
  };
};
