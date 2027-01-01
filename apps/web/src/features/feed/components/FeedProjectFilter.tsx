import { ChevronDownIcon } from 'lucide-react';
import { startTransition, useRef, useState } from 'react';

import { useProjectsQuery } from '@/features/projects/api/projects.api';
import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';

import {
  FEED_ANY_PROJECT_LABEL,
  FEED_NO_PROJECT,
  FEED_NO_PROJECT_LABEL,
} from '../const/feed.constants';
import { FeedProjectFilterList } from './FeedProjectFilterList';

interface Props {
  value?: string;
  onChange: (value?: string) => void;
}

export const FeedProjectFilter = ({ value, onChange }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isProjectChosen = value !== undefined && value !== FEED_NO_PROJECT;
  const { currentData, isError } = useProjectsQuery(undefined, {
    skip: !isProjectChosen,
  });

  const getLabel = () => {
    if (!isProjectChosen) {
      return value === undefined
        ? FEED_ANY_PROJECT_LABEL
        : FEED_NO_PROJECT_LABEL;
    }

    const projects = currentData?.data?.items;
    if (projects) {
      return projects.find((p) => p.id === value)?.name ?? 'Project not found';
    }
    return isError ? 'Selected project' : undefined;
  };
  const label = getLabel();

  const closeTogetherWithUrlChange = () => {
    startTransition(() => {
      setIsOpen(false);
    });
  };

  const onPick = (picked?: string) => {
    buttonRef.current?.focus();
    onChange(picked);
    closeTogetherWithUrlChange();
  };

  return (
    <div role="group" aria-label="Project" className="flex flex-col gap-2">
      <Button
        ref={buttonRef}
        variant="outline"
        aria-expanded={isOpen}
        className="h-10 w-full justify-between md:h-8"
        onClick={() => setIsOpen(!isOpen)}
      >
        {label === undefined ? (
          <>
            <Skeleton className="h-4 w-32 bg-foreground/10" />
            <span className="sr-only">Loading</span>
          </>
        ) : (
          <span className="truncate" title={label}>
            {label}
          </span>
        )}
        <ChevronDownIcon className="text-muted-foreground group-aria-expanded/button:rotate-180" />
      </Button>
      {isOpen && <FeedProjectFilterList value={value} onPick={onPick} />}
    </div>
  );
};
