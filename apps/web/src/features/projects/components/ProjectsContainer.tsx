import { LayersIcon } from 'lucide-react';

import { LoadError } from '@/shared/components/LoadError';
import { Skeleton } from '@/shared/components/ui/skeleton';

import { useProjectsQuery } from '../api/projects.api';
import { ProjectCreateForm } from './ProjectCreateForm';
import { ProjectsList } from './ProjectsList';

export const ProjectsContainer = () => {
  const { data, isError, refetch } = useProjectsQuery(undefined);
  const projects = data?.data?.items;

  const renderContent = () => {
    if (projects?.length) {
      return <ProjectsList projects={projects} />;
    }

    if (projects) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <LayersIcon className="size-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium">No projects yet</h3>
        </div>
      );
    }

    if (isError) {
      return (
        <LoadError
          title="Failed to load the projects"
          onRetry={() => void refetch()}
        />
      );
    }

    return <Skeleton className="h-40 w-full rounded-xl" />;
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-150 flex-col gap-4 px-3 pb-6 md:px-4">
        <header className="flex flex-col">
          <h1 className="flex h-12 items-center px-1 text-lg font-semibold md:px-0">
            Projects
          </h1>
          <ProjectCreateForm />
        </header>
        {renderContent()}
      </div>
    </div>
  );
};
