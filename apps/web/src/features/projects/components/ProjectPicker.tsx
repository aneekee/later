import { LayersIcon } from 'lucide-react';

import type { NoteProjectEntity } from '@later/types';

import { Button } from '@/shared/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/ui/sheet';
import { useIsMobile } from '@/shared/hooks/use-mobile';

import { ProjectPickerList } from './ProjectPickerList';

interface Props {
  noteId: string;
  noteText: string;
  tickedProjects: NoteProjectEntity[];
  // set on a project's page
  pageProjectId?: string;
}

/**
 * The button on a note's card that opens the list of projects in a sheet: at the right
 * side, or on a phone from the bottom and nearly as tall as the screen
 */
export const ProjectPicker = ({
  noteId,
  noteText,
  tickedProjects,
  pageProjectId,
}: Props) => {
  // here and not in the sheet: the hook returns false on its first render,
  // so on a phone the sheet would start to open at the right
  const isMobile = useIsMobile();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Projects"
          title="Projects"
        >
          <LayersIcon />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className="gap-0 outline-none data-[side=bottom]:h-[90dvh] data-[side=bottom]:rounded-t-xl"
        onOpenAutoFocus={(e) => {
          // on a phone the search field would get the focus and open the keyboard
          if (isMobile) {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }
        }}
      >
        <SheetHeader className="pr-12">
          <SheetTitle>Projects</SheetTitle>
          <SheetDescription className="truncate">{noteText}</SheetDescription>
        </SheetHeader>
        {/* mounted only while open, so each opening starts with a new list and an empty search */}
        <ProjectPickerList
          noteId={noteId}
          tickedProjects={tickedProjects}
          pageProjectId={pageProjectId}
        />
      </SheetContent>
    </Sheet>
  );
};
