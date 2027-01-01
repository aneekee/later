import { RefreshCw, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { useProjectsQuery } from '@/features/projects/api/projects.api';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Spinner } from '@/shared/components/ui/spinner';

import {
  FEED_ANY_PROJECT_LABEL,
  FEED_NO_PROJECT,
  FEED_NO_PROJECT_LABEL,
} from '../const/feed.constants';
import { FeedProjectFilterRow } from './FeedProjectFilterRow';

interface Props {
  value?: string;
  onPick: (value?: string) => void;
}

export const FeedProjectFilterList = ({ value, onPick }: Props) => {
  const [search, setSearch] = useState('');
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
        <FeedProjectFilterRow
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
      <div className="flex max-h-68 flex-col overflow-y-auto rounded-lg border p-1 md:max-h-52">
        <FeedProjectFilterRow
          label={FEED_ANY_PROJECT_LABEL}
          isCurrent={value === undefined}
          onClick={() => onPick()}
        />
        <FeedProjectFilterRow
          label={FEED_NO_PROJECT_LABEL}
          isCurrent={value === FEED_NO_PROJECT}
          onClick={() => onPick(FEED_NO_PROJECT)}
        />
        {renderProjects()}
      </div>
    </>
  );
};
