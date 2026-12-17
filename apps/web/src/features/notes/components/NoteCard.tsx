import { memo, useState } from 'react';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { NoteEntity, NoteProjectEntity } from '@later/types';

import { ProjectChips } from '@/features/projects/components/ProjectChips';
import { ProjectPicker } from '@/features/projects/components/ProjectPicker';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/shared/components/ui/card';
import { formatIsoDateTime } from '@/shared/utils/date.util';

import { useBatchedTier } from '../hooks/useBatchedTier';
import { useNoteEditor } from '../hooks/useNoteEditor';
import { DeleteNoteDialog } from './DeleteNoteDialog';
import { NoteEditor } from './NoteEditor';
import { TextWithLinks } from './TextWithLinks';
import { TierSlider } from './TierSlider';

const NO_PROJECTS: NoteProjectEntity[] = [];

interface Props {
  item: NoteEntity;
  // set on a project's page: that project has no chip and the other chips are links.
  // Without it (the feed) the chips are labels
  pageProjectId?: string;
  isJustAdded?: boolean;
}

const NoteCardBase = ({ item, pageProjectId, isJustAdded }: Props) => {
  const { tier, change, cancel } = useBatchedTier(item);
  const { content, isEditing, toggle, silence, pencilRef, editorProps } =
    useNoteEditor(item);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // an API released after the web app doesn't send them yet
  const projects =
    (item.projects as NoteProjectEntity[] | undefined) ?? NO_PROJECTS;
  const chips = projects.filter(({ id }) => id !== pageProjectId);

  const onBeforeDelete = () => {
    cancel();
    silence();
  };

  return (
    <Card className="gap-2">
      <CardHeader>
        <CardDescription className="flex min-w-0 items-center gap-1">
          <time dateTime={item.createdAt} className="shrink-0">
            {formatIsoDateTime(item.createdAt)}
          </time>
          {isJustAdded && (
            <span className="ml-1 rounded-full bg-muted px-2 text-xs/4.5 font-medium text-foreground">
              Just added
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isEditing ? (
          <NoteEditor {...editorProps} />
        ) : (
          <p className="whitespace-pre-wrap wrap-anywhere">
            <TextWithLinks text={content} />
          </p>
        )}
      </CardContent>
      {chips.length > 0 && (
        <CardContent>
          <ProjectChips projects={chips} isLink={!!pageProjectId} />
        </CardContent>
      )}
      <CardFooter className="justify-between gap-4 py-1">
        <TierSlider tier={tier} onChange={change} />
        <div className="flex shrink-0 items-center gap-1">
          <Button
            ref={pencilRef}
            variant="ghost"
            size="icon-sm"
            aria-label="Edit note"
            title="Edit note"
            aria-pressed={isEditing}
            className="aria-pressed:bg-muted aria-pressed:text-foreground dark:aria-pressed:bg-muted/50"
            onClick={toggle}
          >
            <PencilIcon />
          </Button>
          <ProjectPicker
            noteId={item.id}
            noteText={content}
            tickedProjects={projects}
            pageProjectId={pageProjectId}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete note"
            title="Delete note"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20"
            onClick={() => setIsDeleteOpen(true)}
          >
            <Trash2Icon />
          </Button>
        </div>
      </CardFooter>
      {isDeleteOpen && (
        <DeleteNoteDialog
          item={item}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          onBeforeDelete={onBeforeDelete}
        />
      )}
    </Card>
  );
};

export const NoteCard = memo(NoteCardBase);
