import { useCallback, useEffect, useRef, useState } from 'react';

import type { NoteEntity } from '@later/types';

import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useUpdateNoteMutation } from '../api/notes.api';
import type { NoteEditorProps } from '../types/notes.types';

/**
 * The inline editor of one note's text. Pessimistic: Save waits for the server,
 * the editor closes on success and keeps the draft on failure.
 * Only Save and Cancel (Esc, the pencil) close it, never during a save.
 * An unchanged draft closes it without a request.
 * silence() ignores the result of an in-flight save, e.g. before the note
 * is deleted; the next save shows its errors again.
 * content is the text to show: the saved text until the cache catches up.
 */
export const useNoteEditor = (note: Pick<NoteEntity, 'id' | 'content'>) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  // the cache patch reaches the card a frame after the editor closes
  // (RTK batches it to the next animation frame); until then, show the saved text
  const [saved, setSaved] = useState<{ text: string; base: string } | null>(
    null,
  );
  const content = note.content === saved?.base ? saved.text : note.content;

  const pencilRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // guards a second Save or Enter before the re-render
  const isSavingRef = useRef(false);
  const isSilencedRef = useRef(false);
  const isMountedRef = useRef(false);

  const [updateNote] = useUpdateNoteMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  const canSave = !!draft.trim();

  const close = useCallback(() => {
    // the pencil stays mounted, focus it before the editor's buttons go
    pencilRef.current?.focus();
    setIsEditing(false);
  }, []);

  const cancel = useCallback(() => {
    if (isSavingRef.current) {
      return;
    }
    close();
  }, [close]);

  const toggle = useCallback(() => {
    if (isSavingRef.current) {
      return;
    }
    if (isEditing) {
      close();
      return;
    }
    setDraft(content);
    setIsEditing(true);
  }, [isEditing, content, close]);

  const save = useCallback(async () => {
    if (isSavingRef.current || !draft.trim()) {
      return;
    }
    if (draft === content) {
      close();
      return;
    }

    isSavingRef.current = true;
    // a new save after a failed delete, the note still exists
    isSilencedRef.current = false;
    setIsSaving(true);
    try {
      const response = await updateNote({
        noteId: note.id,
        body: { content: draft },
      }).unwrap();
      setSaved({
        text: response.data?.content ?? draft,
        base: note.content,
      });
      if (isMountedRef.current) {
        close();
      }
    } catch (e) {
      // the note is being deleted, its text doesn't matter anymore;
      // TS keeps the narrowing, but silence() may run during the await
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!isSilencedRef.current) {
        console.error('Update note error:', e);
        displayErrorToast(e, 'Note update failed');
      }
      // Save takes the focus on click and loses it while disabled
      if (document.activeElement === document.body) {
        textareaRef.current?.focus();
      }
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [
    draft,
    content,
    note.id,
    note.content,
    updateNote,
    displayErrorToast,
    close,
  ]);

  const silence = useCallback(() => {
    isSilencedRef.current = true;
  }, []);

  // the cursor after the last character
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!isEditing || !textarea) {
      return;
    }
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, [isEditing]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const editorProps: NoteEditorProps = {
    textareaRef,
    draft,
    isSaving,
    canSave,
    onDraftChange: setDraft,
    onSave: () => void save(),
    onCancel: cancel,
  };

  return { content, isEditing, toggle, silence, pencilRef, editorProps };
};
