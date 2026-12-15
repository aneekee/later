import { useState } from 'react';
import { LayersIcon } from 'lucide-react';

import type { NoteProjectEntity } from '@later/types';

import { Button } from '@/shared/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover';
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
  noteText: string;
  tickedProjects: NoteProjectEntity[];
  onToggle: (project: NoteProjectEntity, isTicked: boolean) => void;
}

/**
 * The button on a note's card that opens the list of projects:
 * a popover, or on a phone a sheet nearly as tall as the screen
 */
export const ProjectPicker = ({
  noteText,
  tickedProjects,
  onToggle,
}: Props) => {
  // here and not in the list: the hook returns false on its first render,
  // so on a phone the list would open as a popover for a moment
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(false);

  const trigger = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Projects"
      title="Projects"
    >
      <LayersIcon />
    </Button>
  );
  // mounted only while open, so each opening starts with a new list and an empty search
  const list = (
    <ProjectPickerList tickedProjects={tickedProjects} onToggle={onToggle} />
  );

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          side="bottom"
          className="gap-0 rounded-t-xl outline-none data-[side=bottom]:h-[90dvh]"
          // the search field would get the focus and open the keyboard
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <SheetHeader className="pr-12">
            <SheetTitle>Projects</SheetTitle>
            <SheetDescription className="truncate">{noteText}</SheetDescription>
          </SheetHeader>
          {list}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Projects"
        className="max-h-(--radix-popover-content-available-height) p-0 pt-2.5"
      >
        {list}
      </PopoverContent>
    </Popover>
  );
};
