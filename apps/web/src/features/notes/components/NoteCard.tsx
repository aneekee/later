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
import { cn } from '@/shared/lib/utils';
import { formatIsoDateTime } from '@/shared/utils/date.util';

import { useBatchedTier } from '../hooks/useBatchedTier';
import { useNoteEditor } from '../hooks/useNoteEditor';
import { useNoteProjects } from '../hooks/useNoteProjects';
import { DeleteNoteDialog } from './DeleteNoteDialog';
import { NoteEditor } from './NoteEditor';
import { TextWithLinks } from './TextWithLinks';
import { TierSlider } from './TierSlider';

interface Props {
  item: NoteEntity;
  // set on a project's page: that project has no chip and the other chips are links,
  // and a note taken out of it is dimmed. Without it (the feed) the chips are labels
  pageProject?: NoteProjectEntity;
  isJustAdded?: boolean;
}

const NoteCardBase = ({ item, pageProject, isJustAdded }: Props) => {
  const { tier, change, cancel } = useBatchedTier(item);
  const { content, isEditing, toggle, silence, pencilRef, editorProps } =
    useNoteEditor(item);
  const {
    projects,
    toggle: toggleProject,
    silence: silenceProjects,
  } = useNoteProjects(item);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const chips = projects.filter(({ id }) => id !== pageProject?.id);
  const isRemoved = !!pageProject && chips.length === projects.length;
  const dimmedClassName = isRemoved ? 'opacity-50' : undefined;

  const onBeforeDelete = () => {
    cancel();
    silence();
    silenceProjects();
  };

  return (
    <Card className="gap-2">
      <CardHeader className={dimmedClassName}>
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
      <CardContent className={dimmedClassName}>
        {isEditing ? (
          <NoteEditor {...editorProps} />
        ) : (
          <p className="whitespace-pre-wrap wrap-anywhere">
            <TextWithLinks text={content} />
          </p>
        )}
      </CardContent>
      {chips.length > 0 && (
        <CardContent className={dimmedClassName}>
          <ProjectChips projects={chips} isLink={!!pageProject} />
        </CardContent>
      )}
      {isRemoved && (
        <CardContent className="flex items-center justify-between gap-2">
          <span>Removed from this project</span>
          <Button
            variant="outline"
            size="xs"
            onClick={() => toggleProject(pageProject, true)}
          >
            Undo
          </Button>
        </CardContent>
      )}
      <CardFooter className={cn('justify-between gap-4 py-1', dimmedClassName)}>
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
            noteText={content}
            tickedProjects={projects}
            onToggle={toggleProject}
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
