import { LayersIcon } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/shared/components/ui/button';

export const ProjectNotFound = () => {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <LayersIcon className="size-6 text-muted-foreground" />
      </div>
      <h1 className="text-sm font-medium">Project not found</h1>
      <Button variant="outline" size="sm" asChild>
        <Link to="/projects">Go to Projects</Link>
      </Button>
    </div>
  );
};
