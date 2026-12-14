import { Button } from '@/shared/components/ui/button';
import { Spinner } from '@/shared/components/ui/spinner';
import { Textarea } from '@/shared/components/ui/textarea';

import { NOTE_MAX_LENGTH } from '../const/notes.constants';
import type { NoteEditorProps } from '../types/notes.types';

/**
 * Edits a note's text in place, its state comes from useNoteEditor.
 * The keys match the note input: Enter saves, Shift+Enter adds a line, Esc cancels
 */
export const NoteEditor = ({
  textareaRef,
  draft,
  isSaving,
  canSave,
  onDraftChange,
  onSave,
  onCancel,
}: NoteEditorProps) => {
  return (
    <div className="flex flex-col gap-2">
      {/* readOnly instead of disabled while saving, keeps the focus */}
      <Textarea
        ref={textareaRef}
        value={draft}
        aria-label="Note text"
        className="min-h-0 resize-none"
        readOnly={isSaving}
        maxLength={NOTE_MAX_LENGTH}
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSave();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
        data-enable-grammarly="false"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          {draft.length}/{NOTE_MAX_LENGTH}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button size="sm" disabled={!canSave || isSaving} onClick={onSave}>
            {isSaving ? <Spinner /> : null}
            Save
          </Button>
        </div>
      </div>
    </div>
  );
};
