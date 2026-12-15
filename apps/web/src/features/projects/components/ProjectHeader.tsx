import { PencilIcon, Trash2Icon } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { ProjectEntity } from '@later/types';

import { Button } from '@/shared/components/ui/button';

import { formatNoteCount } from '../utils/projects.utils';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectRenameForm } from './ProjectRenameForm';

interface Props {
  project: ProjectEntity;
  // the notes in the project now, project.noteCount is the one from the last load
  noteCount: number;
  // those of them that are in no other project
  onlyHereCount: number;
}

export const ProjectHeader = ({ project, noteCount, onlyHereCount }: Props) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // the cache patch reaches the header a frame after the field closes
  // (RTK batches it to the next animation frame); until then, show the saved name
  const [saved, setSaved] = useState<{ name: string; base: string } | null>(
    null,
  );
  const name = project.name === saved?.base ? saved.name : project.name;

  const renameButtonRef = useRef<HTMLButtonElement>(null);

  const onRenameClose = (isFocusHere: boolean) => {
    // the button mounts again before it takes the focus
    flushSync(() => setIsRenaming(false));
    if (isFocusHere) {
      renameButtonRef.current?.focus({ preventScroll: true });
    }
  };

  return (
    <div className="px-1 md:px-0">
      <div className="flex h-11 items-center gap-2">
        {isRenaming ? (
          <ProjectRenameForm
            projectId={project.id}
            name={name}
            onRenamed={(newName) =>
              setSaved({ name: newName, base: project.name })
            }
            onClose={onRenameClose}
          />
        ) : (
          <>
            <h1
              className="min-w-0 flex-1 truncate text-lg font-semibold"
              title={name}
            >
              {name}
            </h1>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                ref={renameButtonRef}
                variant="ghost"
                size="icon-sm"
                aria-label="Rename project"
                title="Rename project"
                onClick={() => setIsRenaming(true)}
              >
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete project"
                title="Delete project"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
                onClick={() => setIsDeleteOpen(true)}
              >
                <Trash2Icon />
              </Button>
            </div>
          </>
        )}
      </div>
      <p className="text-[13px] text-muted-foreground">
        <span className="tabular-nums">{formatNoteCount(noteCount)}</span>
        {' · by tier, S to D, then oldest first'}
      </p>
      {isDeleteOpen && (
        <DeleteProjectDialog
          projectId={project.id}
          name={name}
          onlyHereCount={onlyHereCount}
          alsoElsewhereCount={noteCount - onlyHereCount}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
        />
      )}
    </div>
  );
};
