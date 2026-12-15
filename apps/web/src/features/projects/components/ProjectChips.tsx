import { useState } from 'react';
import { LayersIcon } from 'lucide-react';

import type { NoteProjectEntity } from '@later/types';

import { cn } from '@/shared/lib/utils';

import { PHONE_CHIPS_COUNT } from '../const/projects.constants';

interface Props {
  projects: NoteProjectEntity[];
}

const CHIP_CLASS_NAME =
  'inline-flex h-5.5 max-w-full min-w-0 items-center gap-1 rounded-full border bg-muted px-2 text-xs font-medium';

/**
 * One chip per project of a note. A phone shows the first ones and "+N",
 * which shows the rest of this card's chips until the card unmounts
 */
export const ProjectChips = ({ projects }: Props) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const hiddenCount = isExpanded ? 0 : projects.length - PHONE_CHIPS_COUNT;

  return (
    <div className="flex flex-wrap gap-1.5">
      {projects.map((project, i) => (
        <span
          key={project.id}
          title={project.name}
          className={cn(
            CHIP_CLASS_NAME,
            // CSS instead of useIsMobile, nothing jumps after the first render
            !isExpanded && i >= PHONE_CHIPS_COUNT && 'max-md:hidden',
          )}
        >
          <LayersIcon className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{project.name}</span>
        </span>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          aria-label={`+${String(hiddenCount)} more ${hiddenCount === 1 ? 'project' : 'projects'}`}
          className={cn(
            CHIP_CLASS_NAME,
            'outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden',
          )}
          onClick={() => setIsExpanded(true)}
        >
          +{hiddenCount}
        </button>
      )}
    </div>
  );
};
