import { Button } from '@/shared/components/ui/button';

interface Props {
  onStartOver: () => void;
}

export const FeedEnd = ({ onStartOver }: Props) => {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-6 text-center text-sm text-muted-foreground">
      <p>That&apos;s all for now</p>
      <Button variant="outline" size="sm" onClick={onStartOver}>
        Start over
      </Button>
    </div>
  );
};
