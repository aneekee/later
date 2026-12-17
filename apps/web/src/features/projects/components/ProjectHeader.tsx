import { PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import type { NoteEntity, ProjectEntity } from '@later/types';

import { Button } from '@/shared/components/ui/button';

import { formatNoteCount } from '../utils/projects.utils';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectRenameForm } from './ProjectRenameForm';

interface Props {
  project: ProjectEntity;
  items: NoteEntity[];
}

export const ProjectHeader = ({ project, items }: Props) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // only this header renames the project while its page is open
  const [name, setName] = useState(project.name);

  const onlyHereIds = items
    .filter((item) => item.projects.length === 1)
    .map((item) => item.id);

  return (
    <div className="px-1 md:px-0">
      <div className="flex h-11 items-center gap-2">
        {isRenaming ? (
          <ProjectRenameForm
            projectId={project.id}
            name={name}
            onRenamed={setName}
            onClose={() => setIsRenaming(false)}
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
        <span className="tabular-nums">{formatNoteCount(items.length)}</span>
        {' · by tier, S to D, then oldest first'}
      </p>
      {isDeleteOpen && (
        <DeleteProjectDialog
          projectId={project.id}
          name={name}
          onlyHereIds={onlyHereIds}
          alsoElsewhereCount={items.length - onlyHereIds.length}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
        />
      )}
    </div>
  );
};
