import { useState } from 'react';

import type { NoteEntity, ProjectEntity } from '@later/types';

import { NoteCard } from '@/features/notes/components/NoteCard';
import { NoteInput } from '@/features/notes/components/NoteInput';

import { ProjectHeader } from './ProjectHeader';

interface Props {
  project: ProjectEntity;
  items: NoteEntity[];
}

export const ProjectContent = ({ project, items }: Props) => {
  // the cards keep the places they had when the page opened, however often it's refetched
  const [firstIds] = useState(() => items.map((item) => item.id));

  const addedItems = items
    .filter((item) => !firstIds.includes(item.id))
    .reverse();
  const firstItems = firstIds.flatMap((id) =>
    items.filter((item) => item.id === id),
  );

  return (
    <>
      <ProjectHeader project={project} items={items} />
      <NoteInput
        projectId={project.id}
        placeholder="Add a note to this project…"
      />
      {items.length > 0 ? (
        <div className="flex flex-col gap-3 pt-1">
          {[...addedItems, ...firstItems].map((item) => (
            <NoteCard
              key={item.id}
              item={item}
              pageProjectId={project.id}
              isJustAdded={addedItems.includes(item)}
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
