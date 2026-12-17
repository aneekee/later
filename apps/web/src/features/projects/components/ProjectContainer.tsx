import { Link } from 'react-router';

import { LoadError } from '@/shared/components/LoadError';
import { Skeleton } from '@/shared/components/ui/skeleton';

import { useProjectNotesQuery } from '../api/projects.api';
import { ProjectContent } from './ProjectContent';
import { ProjectNotFound } from './ProjectNotFound';

interface Props {
  projectId: string;
}

export const ProjectContainer = ({ projectId }: Props) => {
  const { data, error, isError, refetch } = useProjectNotesQuery({ projectId });

  if (isError && 'status' in error && error.status === 403) {
    return <ProjectNotFound />;
  }

  const renderContent = () => {
    if (!data?.data) {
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

    return (
      <ProjectContent project={data.data.project} items={data.data.items} />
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
