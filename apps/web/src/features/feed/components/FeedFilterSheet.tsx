import { SlidersHorizontalIcon } from 'lucide-react';

import { formatNoteCount } from '@/features/projects/utils/projects.utils';
import { SideSheetContent } from '@/shared/components/SideSheetContent';
import { Button } from '@/shared/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/ui/sheet';

import type { useFeedFilters } from '../hooks/useFeedFilters';
import { FeedFilterControls } from './FeedFilterControls';

interface Props {
  feedFilters: ReturnType<typeof useFeedFilters>;
  // the notes in the visit's order, unset until it has loaded
  noteCount?: number;
}

/** The button that opens the filters in a sheet, where the filter column doesn't fit */
export const FeedFilterSheet = ({ feedFilters, noteCount }: Props) => {
  const { filterCount } = feedFilters;
  const label = filterCount
    ? `Search and filters, ${String(filterCount)} on`
    : 'Search and filters';

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label={label}
          title={label}
          className="relative @min-[900px]:hidden"
        >
          <SlidersHorizontalIcon />
          {filterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-4.5 min-w-4.5 rounded-full bg-primary px-1 text-xs leading-4.5 font-semibold text-primary-foreground">
              {filterCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SideSheetContent>
        <SheetTitle className="sr-only">Search and filters</SheetTitle>
        {/* starts below the close button, so nothing scrolls under it */}
        <div className="mt-11 min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">
          <FeedFilterControls feedFilters={feedFilters} />
        </div>
        <SheetFooter className="border-t">
          <SheetClose asChild>
            <Button className="h-10 md:h-8">
              {noteCount === undefined
                ? 'Show notes'
                : `Show ${formatNoteCount(noteCount)}`}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SideSheetContent>
    </Sheet>
  );
};
