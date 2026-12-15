import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Spinner } from '@/shared/components/ui/spinner';
import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useDeleteProjectMutation } from '../api/projects.api';

interface Props {
  projectId: string;
  name: string;
  // the project's notes that are in no other project, and the rest of them
  onlyHereCount: number;
  alsoElsewhereCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DeleteProjectDialog = ({
  projectId,
  name,
  onlyHereCount,
  alsoElsewhereCount,
  open,
  onOpenChange,
}: Props) => {
  const [isDeletingNotes, setIsDeletingNotes] = useState(true);
  const isMountedRef = useRef(false);

  const navigate = useNavigate();
  const { displayErrorToast } = useDisplayErrorToast();
  const [deleteProject, { isLoading }] = useDeleteProjectMutation();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // can't be dismissed while the request is pending
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && isLoading) {
      return;
    }
    onOpenChange(isOpen);
  };

  const onDelete = async () => {
    try {
      await deleteProject({
        projectId,
        // without the checkbox there are no notes to delete
        deleteNotes: onlyHereCount > 0 && isDeletingNotes,
      }).unwrap();
      // the user may have left the page during the request. Replaced, so Back
      // doesn't open the deleted project
      if (isMountedRef.current) {
        void navigate('/projects', { replace: true });
      }
    } catch (e) {
      console.error('Delete project error:', e);
      displayErrorToast(e, 'Project delete failed');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete project</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            Delete &quot;{name}&quot;? This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        {onlyHereCount > 0 && (
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              className="mt-0.5"
              checked={isDeletingNotes}
              disabled={isLoading}
              onCheckedChange={(checked) =>
                setIsDeletingNotes(checked === true)
              }
            />
            {onlyHereCount === 1
              ? "Also delete its 1 note that isn't in another project"
              : `Also delete its ${String(onlyHereCount)} notes that aren't in another project`}
          </label>
        )}
        {alsoElsewhereCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {alsoElsewhereCount === 1
              ? 'Its 1 note that is also in another project stays.'
              : `Its ${String(alsoElsewhereCount)} notes that are also in another project stay.`}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={isLoading}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isLoading}
            onClick={() => void onDelete()}
          >
            {isLoading ? <Spinner /> : null}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
