import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';

import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Spinner } from '@/shared/components/ui/spinner';
import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useRenameProjectMutation } from '../api/projects.api';
import { PROJECT_NAME_MAX_LENGTH } from '../const/projects.constants';

interface Props {
  projectId: string;
  name: string;
  onRenamed: (name: string) => void;
  // isFocusHere: the focus was still on the form, not on a field the user moved to
  onClose: (isFocusHere: boolean) => void;
}

/**
 * Pessimistic: waits for the server, closes on success and keeps the text on failure.
 * Enter or Save saves, Esc or Cancel closes it, never during a save.
 * An unchanged name closes it without a request
 */
export const ProjectRenameForm = ({
  projectId,
  name,
  onRenamed,
  onClose,
}: Props) => {
  const [draft, setDraft] = useState(name);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [renameProject, { isLoading }] = useRenameProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  const canSave = !!draft.trim() && !isLoading;

  // the cursor after the last character
  useEffect(() => {
    const input = inputRef.current;
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }, []);

  // Save loses the focus while disabled
  const isFocusHere = () =>
    document.activeElement === document.body ||
    !!formRef.current?.contains(document.activeElement);

  const onCancel = () => {
    if (!isLoading) {
      onClose(true);
    }
  };

  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!canSave) {
      return;
    }
    // the API trims the name
    if (draft.trim() === name) {
      onClose(true);
      return;
    }

    try {
      const response = await renameProject({
        projectId,
        body: { name: draft },
      }).unwrap();
      onRenamed(response.data?.name ?? draft.trim());
      onClose(isFocusHere());
    } catch (e) {
      console.error('Rename project error:', e);
      displayErrorToast(e, 'Project rename failed');
      if (document.activeElement === document.body) {
        inputRef.current?.focus({ preventScroll: true });
      }
    }
  };

  return (
    <form
      ref={formRef}
      className="flex min-w-0 flex-1 items-center gap-2"
      onSubmit={(e) => void onSubmit(e)}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }}
    >
      {/* readOnly instead of disabled while saving, keeps the focus */}
      <Input
        ref={inputRef}
        value={draft}
        className="h-9"
        aria-label="Project name"
        autoComplete="off"
        readOnly={isLoading}
        maxLength={PROJECT_NAME_MAX_LENGTH}
        onChange={(e) => setDraft(e.target.value)}
      />
      <Button type="submit" disabled={!canSave}>
        {isLoading ? <Spinner /> : null}
        Save
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={isLoading}
        onClick={onCancel}
      >
        Cancel
      </Button>
    </form>
  );
};
