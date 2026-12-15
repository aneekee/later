import { useCallback, useMemo, useRef, useState } from 'react';

import type { NoteEntity, NoteProjectEntity } from '@later/types';

import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import {
  useAddNoteToProjectMutation,
  useRemoveNoteFromProjectMutation,
} from '../api/notes.api';
import type { NoteProjectChoice } from '../types/notes.types';

const NO_PROJECTS: NoteProjectEntity[] = [];

const hasProject = (projects: NoteProjectEntity[], projectId: string) =>
  projects.some(({ id }) => id === projectId);

/**
 * Optimistic projects of one note. Each tick is shown and sent at once. Requests
 * for the same project never overlap: when one ends, the latest choice is sent
 * if it differs. Different projects don't wait for each other. A failure reverts
 * only its own project to the last saved state.
 * silence() ignores the failures of running changes, e.g. before the note is
 * deleted; the next change shows its errors again.
 * projects are the ones to show: the cached ones with the choices on top.
 */
export const useNoteProjects = (note: Pick<NoteEntity, 'id' | 'projects'>) => {
  // an API released after the web app doesn't send them yet
  const cached =
    (note.projects as NoteProjectEntity[] | undefined) ?? NO_PROJECTS;

  const [choices, setChoices] = useState<NoteProjectChoice[]>([]);

  // the latest choice and the last saved state by project id, readable from async code
  const latestRef = useRef(new Map<string, boolean>());
  const savedRef = useRef(new Map<string, boolean>());
  const sendingRef = useRef(new Set<string>());
  const isSilencedRef = useRef(false);

  const [addNoteToProject] = useAddNoteToProjectMutation();
  const [removeNoteFromProject] = useRemoveNoteFromProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  // the cache patch reaches the card a frame after the response (RTK batches it
  // to the next animation frame), so a saved choice goes only once the cache has it
  const openChoices = choices.filter(
    ({ project, isTicked, isSaved }) =>
      !isSaved || hasProject(cached, project.id) !== isTicked,
  );
  if (openChoices.length !== choices.length) {
    setChoices(openChoices);
  }

  const projects = useMemo(() => {
    const isUnticked = (projectId: string) =>
      choices.some((c) => c.project.id === projectId && !c.isTicked);

    return [
      ...cached.filter(({ id }) => !isUnticked(id)),
      // the projects ticked on this card go last, as the API returns them
      ...choices
        .filter((c) => c.isTicked && !hasProject(cached, c.project.id))
        .map((c) => c.project),
    ];
  }, [cached, choices]);

  const send = useCallback(
    async (project: NoteProjectEntity) => {
      // the running loop picks up the latest choice
      if (sendingRef.current.has(project.id)) {
        return;
      }

      sendingRef.current.add(project.id);
      try {
        for (;;) {
          const isTicked = latestRef.current.get(project.id) ?? false;
          if (isTicked === savedRef.current.get(project.id)) {
            break;
          }

          if (isTicked) {
            await addNoteToProject({ noteId: note.id, project }).unwrap();
          } else {
            await removeNoteFromProject({
              noteId: note.id,
              projectId: project.id,
            }).unwrap();
          }
          savedRef.current.set(project.id, isTicked);
        }

        setChoices((prev) =>
          prev.map((c) =>
            c.project.id === project.id ? { ...c, isSaved: true } : c,
          ),
        );
      } catch (e) {
        // the user already went back to the saved state, the failed choice isn't wanted anymore
        const isBack =
          latestRef.current.get(project.id) ===
          savedRef.current.get(project.id);

        setChoices((prev) => prev.filter((c) => c.project.id !== project.id));
        if (!isBack && !isSilencedRef.current) {
          console.error('Change note projects error:', e);
          displayErrorToast(e, "Couldn't change the note's projects");
        }
      } finally {
        sendingRef.current.delete(project.id);
      }
    },
    [note.id, addNoteToProject, removeNoteFromProject, displayErrorToast],
  );

  const toggle = useCallback(
    (project: NoteProjectEntity, isTicked: boolean) => {
      // a new change after a failed delete, the note still exists
      isSilencedRef.current = false;
      // set once: after that only this hook changes the note's projects
      if (!savedRef.current.has(project.id)) {
        savedRef.current.set(project.id, hasProject(cached, project.id));
      }
      latestRef.current.set(project.id, isTicked);
      setChoices((prev) => [
        ...prev.filter((c) => c.project.id !== project.id),
        { project, isTicked, isSaved: false },
      ]);
      void send(project);
    },
    [cached, send],
  );

  const silence = useCallback(() => {
    isSilencedRef.current = true;
  }, []);

  return { projects, toggle, silence };
};
