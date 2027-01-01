import { CheckIcon } from 'lucide-react';

interface Props {
  label: string;
  isCurrent: boolean;
  onClick: () => void;
}

export const FeedProjectFilterRow = ({ label, isCurrent, onClick }: Props) => (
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
