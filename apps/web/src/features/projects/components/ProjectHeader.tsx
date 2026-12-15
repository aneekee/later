import type { ProjectEntity } from '@later/types';

import { formatNoteCount } from '../utils/projects.utils';

interface Props {
  project: ProjectEntity;
  // the notes in the project now, project.noteCount is the one from the last load
  noteCount: number;
}

export const ProjectHeader = ({ project, noteCount }: Props) => {
  return (
    <div className="px-1 md:px-0">
      <div className="flex h-11 items-center gap-2">
        <h1
          className="min-w-0 flex-1 truncate text-lg font-semibold"
          title={project.name}
        >
          {project.name}
        </h1>
      </div>
      <p className="text-[13px] text-muted-foreground">
        <span className="tabular-nums">{formatNoteCount(noteCount)}</span>
        {' · by tier, S to D, then oldest first'}
      </p>
    </div>
  );
};
