import { memo, useState } from 'react';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { NoteEntity } from '@later/types';

import { NoteEditor } from '@/features/notes/components/NoteEditor';
import { useNoteEditor } from '@/features/notes/hooks/useNoteEditor';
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
import { DeleteFeedNoteDialog } from './DeleteFeedNoteDialog';
import { FeedTierSlider } from './FeedTierSlider';
import { TextWithLinks } from './TextWithLinks';

interface Props {
  item: NoteEntity;
}

const FeedItemCard = ({ item }: Props) => {
  const { tier, change, cancel } = useBatchedTier(item);
  const { content, isEditing, toggle, silence, pencilRef, editorProps } =
    useNoteEditor(item);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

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
      <CardFooter className="justify-between gap-4 py-1">
        <FeedTierSlider tier={tier} onChange={change} />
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
        <DeleteFeedNoteDialog
          item={item}
          open={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          onBeforeDelete={onBeforeDelete}
        />
      )}
    </Card>
  );
};

export const FeedItem = memo(FeedItemCard);
