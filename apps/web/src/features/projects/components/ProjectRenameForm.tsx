import { useState, type KeyboardEvent, type SubmitEvent } from 'react';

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
  onClose: () => void;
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

  const [renameProject, { isLoading }] = useRenameProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  const canSave = !!draft.trim() && !isLoading;

  const onCancel = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!canSave) {
      return;
    }
    // the API trims the name
    if (draft.trim() === name) {
      onClose();
      return;
    }

    try {
      const response = await renameProject({
        projectId,
        body: { name: draft },
      }).unwrap();
      onRenamed(response.data?.name ?? draft.trim());
      onClose();
    } catch (e) {
      console.error('Rename project error:', e);
      displayErrorToast(e, 'Project rename failed');
    }
  };

  return (
    <form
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
        autoFocus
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
