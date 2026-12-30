import { AlertCircle, RefreshCw } from 'lucide-react';

import { Button } from '@/shared/components/ui/button';

interface Props {
  title: string;
  // without it, trying again would fail the same way
  onRetry?: () => void;
  secondButton?: { label: string; onClick: () => void };
}

export const LoadError = ({ title, onRetry, secondButton }: Props) => {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="flex max-w-xs flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="size-6 text-destructive" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          {onRetry && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Please check your connection and try again.
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="size-4" />
              Try again
            </Button>
          )}
          {secondButton && (
            <Button variant="outline" size="sm" onClick={secondButton.onClick}>
              {secondButton.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
