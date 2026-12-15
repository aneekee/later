import { useRef, useState, type SubmitEvent } from 'react';
import { PlusIcon } from 'lucide-react';

import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Spinner } from '@/shared/components/ui/spinner';
import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useCreateProjectMutation } from '../api/projects.api';
import { PROJECT_NAME_MAX_LENGTH } from '../const/projects.constants';

/**
 * Pessimistic: the name is cleared only after the project is created
 */
export const ProjectCreateForm = () => {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const [createProject, { isLoading }] = useCreateProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  const canSubmit = !!name.trim() && !isLoading;

  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }

    try {
      await createProject({ body: { name } }).unwrap();
      setName('');
      // the Create button takes the focus on click, keep typing the next name
      inputRef.current?.focus();
    } catch (e) {
      console.error('Create project error:', e);
      displayErrorToast(e, 'Project create failed');
    }
  };

  return (
    <form className="flex gap-2" onSubmit={(e) => void onSubmit(e)}>
      {/* readOnly instead of disabled while pending, keeps the focus */}
      <Input
        ref={inputRef}
        value={name}
        className="h-9"
        aria-label="New project name"
        placeholder="New project name"
        autoComplete="off"
        readOnly={isLoading}
        maxLength={PROJECT_NAME_MAX_LENGTH}
        onChange={(e) => setName(e.target.value)}
      />
      <Button type="submit" size="lg" disabled={!canSubmit}>
        {isLoading ? <Spinner /> : <PlusIcon />}
        Create
      </Button>
    </form>
  );
};
