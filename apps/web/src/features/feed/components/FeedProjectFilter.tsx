import {
  CheckIcon,
  ChevronDownIcon,
  RefreshCw,
  SearchIcon,
} from 'lucide-react';
import { startTransition, useRef, useState } from 'react';

import { useProjectsQuery } from '@/features/projects/api/projects.api';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { Spinner } from '@/shared/components/ui/spinner';

import { FEED_NO_PROJECT } from '../const/feed.constants';

interface Props {
  // as the page's URL holds it: unset, "none" or a project's id
  value?: string;
  onChange: (value?: string) => void;
}

const ANY_PROJECT_LABEL = 'Any project';
const NO_PROJECT_LABEL = 'No project';

/** The control that shows the chosen project and expands in place into the list */
export const FeedProjectFilter = ({ value, onChange }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // only for the name of the chosen project
  const isProjectChosen = value !== undefined && value !== FEED_NO_PROJECT;
  const { currentData, isError } = useProjectsQuery(undefined, {
    skip: !isProjectChosen,
  });

  const getLabel = () => {
    if (!isProjectChosen) {
      return value === undefined ? ANY_PROJECT_LABEL : NO_PROJECT_LABEL;
    }

    const projects = currentData?.data?.items;
    if (projects) {
      return projects.find((p) => p.id === value)?.name ?? 'Project not found';
    }
    return isError ? 'Selected project' : undefined;
  };
  const label = getLabel();

  const onPick = (picked?: string) => {
    // the row that has the focus is about to go
    buttonRef.current?.focus();
    onChange(picked);
    // together with the new URL, which the router renders as a transition too. Closed
    // before it, the list would drop the projects, and the name would load once more
    startTransition(() => {
      setIsOpen(false);
    });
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
            {/* its own color is the button's while hovered or open */}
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
      {/* mounted only while open, so each opening loads the projects and starts with an empty search */}
      {isOpen && <ProjectList value={value} onPick={onPick} />}
    </div>
  );
};

interface ProjectListProps {
  value?: string;
  onPick: (value?: string) => void;
}

const ProjectList = ({ value, onPick }: ProjectListProps) => {
  const [search, setSearch] = useState('');
  // also when the control above already holds the projects
  const { currentData, isError, refetch } = useProjectsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const projects = currentData?.data?.items;
  const name = search.trim().toLowerCase();

  const renderProjects = () => {
    if (isError) {
      return (
        <div className="flex flex-col items-center gap-3 px-4 py-4 text-center text-sm text-muted-foreground">
          <span>Couldn&apos;t load the projects</span>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            <RefreshCw />
            Try again
          </Button>
        </div>
      );
    }

    if (!projects) {
      return (
        <div className="flex justify-center py-4">
          <Spinner />
        </div>
      );
    }

    return projects
      .filter((p) => p.name.toLowerCase().includes(name))
      .map((p) => (
        <ProjectRow
          key={p.id}
          label={p.name}
          isCurrent={value === p.id}
          onClick={() => onPick(p.id)}
        />
      ));
  };

  return (
    <>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={search}
          className="h-10 pl-8 md:h-8"
          aria-label="Find a project"
          placeholder="Find a project"
          autoComplete="off"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {/* about 6 rows tall */}
      <div className="flex max-h-68 flex-col overflow-y-auto rounded-lg border p-1 md:max-h-52">
        <ProjectRow
          label={ANY_PROJECT_LABEL}
          isCurrent={value === undefined}
          onClick={() => onPick()}
        />
        <ProjectRow
          label={NO_PROJECT_LABEL}
          isCurrent={value === FEED_NO_PROJECT}
          onClick={() => onPick(FEED_NO_PROJECT)}
        />
        {renderProjects()}
      </div>
    </>
  );
};

interface ProjectRowProps {
  label: string;
  isCurrent: boolean;
  onClick: () => void;
}

const ProjectRow = ({ label, isCurrent, onClick }: ProjectRowProps) => (
  <button
    type="button"
    aria-pressed={isCurrent}
    className="flex h-11 w-full shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted md:h-8"
    onClick={onClick}
  >
    <span className="min-w-0 flex-1 truncate" title={label}>
      {label}
    </span>
    {isCurrent && <CheckIcon aria-hidden="true" className="size-4 shrink-0" />}
  </button>
);
