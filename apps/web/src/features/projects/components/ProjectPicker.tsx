import { LayersIcon } from 'lucide-react';

import type { NoteProjectEntity } from '@later/types';

import { SideSheetContent } from '@/shared/components/SideSheetContent';
import { Button } from '@/shared/components/ui/button';
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/ui/sheet';

import { ProjectPickerList } from './ProjectPickerList';

interface Props {
  noteId: string;
  noteText: string;
  tickedProjects: NoteProjectEntity[];
  // set on a project's page
  pageProjectId?: string;
}

/** The button on a note's card that opens the list of projects in a sheet */
export const ProjectPicker = ({
  noteId,
  noteText,
  tickedProjects,
  pageProjectId,
}: Props) => {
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
      <SideSheetContent>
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
      </SideSheetContent>
    </Sheet>
  );
};
