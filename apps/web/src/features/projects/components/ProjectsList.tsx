import { ChevronRightIcon, LayersIcon } from 'lucide-react';
import { Link } from 'react-router';

import type { ProjectEntity } from '@later/types';

import { formatNoteCount } from '@/features/notes/utils/notes.utils';

interface Props {
  projects: ProjectEntity[];
}

export const ProjectsList = ({ projects }: Props) => {
  return (
    <ul className="divide-y overflow-hidden rounded-xl bg-card text-sm ring-1 ring-foreground/10">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            to={`/projects/${project.id}`}
            className="flex items-center gap-3 px-4 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <LayersIcon className="size-4" />
            </span>
            <span
              className="min-w-0 flex-1 truncate font-medium"
              title={project.name}
            >
              {project.name}
            </span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {formatNoteCount(project.noteCount)}
            </span>
            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
};
