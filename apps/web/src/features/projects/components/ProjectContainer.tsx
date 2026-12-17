import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';

import type { NoteEntity } from '@later/types';

import { NoteCard } from '@/features/notes/components/NoteCard';
import { NoteInput } from '@/features/notes/components/NoteInput';
import { LoadError } from '@/shared/components/LoadError';
import { Skeleton } from '@/shared/components/ui/skeleton';

import { useProjectNotesQuery } from '../api/projects.api';
import { ProjectHeader } from './ProjectHeader';
import { ProjectNotFound } from './ProjectNotFound';

interface Props {
  projectId: string;
}

export const ProjectContainer = ({ projectId }: Props) => {
  const { data, error, isError, refetch } = useProjectNotesQuery({ projectId });
  // the notes created on this visit to the page
  const [addedIds, setAddedIds] = useState<string[]>([]);

  const onCreated = useCallback((note: NoteEntity) => {
    setAddedIds((prev) => [...prev, note.id]);
  }, []);

  const project = data?.data?.project;
  const items = data?.data?.items ?? [];
  const projectName = project?.name ?? '';
  // the cards are memoized, keep the same object while nothing changes
  const pageProject = useMemo(
    () => ({ id: projectId, name: projectName }),
    [projectId, projectName],
  );

  if (isError && 'status' in error && error.status === 403) {
    return <ProjectNotFound />;
  }

  const renderContent = () => {
    if (!project) {
      if (isError) {
        return (
          <LoadError
            title="Failed to load the project"
            onRetry={() => void refetch()}
          />
        );
      }

      return (
        <>
          <Skeleton className="h-11 w-60" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </>
      );
    }

    // a card taken out of the project stays in the list until the next load
    const projectItems = items.filter((item) =>
      item.projects.some(({ id }) => id === projectId),
    );
    const onlyHereIds = projectItems
      .filter((item) => item.projects.length === 1)
      .map((item) => item.id);

    return (
      <>
        <ProjectHeader
          project={project}
          noteCount={projectItems.length}
          onlyHereIds={onlyHereIds}
        />
        <NoteInput
          projectId={projectId}
          placeholder="Add a note to this project…"
          onCreated={onCreated}
        />
        {items.length > 0 ? (
          <div className="flex flex-col gap-3 pt-1">
            {items.map((item) => (
              <NoteCard
                key={item.id}
                item={item}
                pageProject={pageProject}
                isJustAdded={addedIds.includes(item.id)}
              />
            ))}
          </div>
        ) : (
          <p className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
            No notes in this project yet
          </p>
        )}
      </>
    );
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-150 flex-col gap-3 px-3 pb-6 md:px-4">
        <Link
          to="/projects"
          className="mt-3 -mb-3 self-start px-1 text-[13px] text-muted-foreground hover:text-foreground md:px-0"
        >
          Projects <span aria-hidden="true">/</span>
        </Link>
        {renderContent()}
      </div>
    </div>
  );
};
