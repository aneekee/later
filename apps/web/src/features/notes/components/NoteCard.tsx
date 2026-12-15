import { memo, useState } from 'react';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { NoteEntity } from '@later/types';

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
import { useNoteProjects } from '../hooks/useNoteProjects';
import { DeleteNoteDialog } from './DeleteNoteDialog';
import { NoteEditor } from './NoteEditor';
import { TextWithLinks } from './TextWithLinks';
import { TierSlider } from './TierSlider';

interface Props {
  item: NoteEntity;
}

const NoteCardBase = ({ item }: Props) => {
  const { tier, change, cancel } = useBatchedTier(item);
  const { content, isEditing, toggle, silence, pencilRef, editorProps } =
    useNoteEditor(item);
  const {
    projects,
    toggle: toggleProject,
    silence: silenceProjects,
  } = useNoteProjects(item);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const onBeforeDelete = () => {
    cancel();
    silence();
    silenceProjects();
  };

  return (
    <Card className="gap-2">
      <CardHeader>
        <CardDescription className="flex min-w-0 items-center gap-1">
          <time dateTime={item.createdAt} className="shrink-0">
            {formatIsoDateTime(item.createdAt)}
          </time>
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
      {projects.length > 0 && (
        <CardContent>
          <ProjectChips projects={projects} />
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
