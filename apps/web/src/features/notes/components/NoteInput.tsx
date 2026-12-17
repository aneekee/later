import { Send } from 'lucide-react';
import { useRef, useState } from 'react';

import type { NoteEntity } from '@later/types';

import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';
import { Textarea } from '@/shared/components/ui/textarea';
import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import { useCreateNoteMutation } from '../api/notes.api';
import { NOTE_MAX_LENGTH } from '../const/notes.constants';

interface Props {
  // the project to create the notes in, none in the feed
  projectId?: string;
  placeholder?: string;
  onCreated?: (note: NoteEntity) => void;
}

/**
 * Creates a note; it's created as seen, so it joins the end of the rotation
 * and doesn't show in the feed's current visit.
 * Pessimistic: the text is cleared only after the note is created
 */
export const NoteInput = ({
  projectId,
  placeholder = 'Add a note…',
  onCreated,
}: Props) => {
  const [content, setContent] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [createNote, { isLoading }] = useCreateNoteMutation();

  const { displayErrorToast } = useDisplayErrorToast();

  const canSubmit = !!content.trim() && !isLoading;

  const onNoteSubmit = async () => {
    // the Send button takes the focus on click, keep typing the next note. Not after
    // the request: the user may be typing elsewhere by then
    textareaRef.current?.focus();

    try {
      const response = await createNote({
        body: { content, projectId },
      }).unwrap();
      setContent('');
      if (response.data) {
        onCreated?.(response.data);
      }
    } catch (e) {
      console.error(e);
      displayErrorToast(e, 'Note create failed');
    }
  };

  return (
    <div className="flex gap-2 items-end">
      <div className="grow">
        {/* readOnly instead of disabled while pending, keeps the focus */}
        <Textarea
          ref={textareaRef}
          value={content}
          rows={1}
          className="min-h-0 max-h-48 resize-none"
          placeholder={placeholder}
          readOnly={isLoading}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (canSubmit) {
                void onNoteSubmit();
              }
            }
          }}
          maxLength={NOTE_MAX_LENGTH}
          data-enable-grammarly="false"
        />
      </div>
      <div>
        <Button
          type="submit"
          size="icon"
          className="size-9 shrink-0"
          aria-label="Add note"
          disabled={!canSubmit}
          onClick={() => void onNoteSubmit()}
        >
          {isLoading ? <Spinner /> : <Send className="size-4" />}
        </Button>
      </div>
    </div>
  );
};
