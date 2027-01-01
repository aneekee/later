import type { LucideIcon } from 'lucide-react';

import { Button } from '@/shared/components/ui/button';

interface Props {
  icon: LucideIcon;
  title: string;
  onClearFilters: () => void;
}

export const FeedFilterMessage = ({
  icon: Icon,
  title,
  onClearFilters,
}: Props) => {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon className="size-6 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-medium">{title}</h3>
      <Button variant="outline" size="sm" onClick={onClearFilters}>
        Clear filters
      </Button>
    </div>
  );
};
