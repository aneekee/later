import { useEffect } from 'react';

import { useNotesQuery } from '@/features/notes/api/notes.api';
import { NoteCard } from '@/features/notes/components/NoteCard';

import { useMarkNotesSeenMutation } from '../api/feed.api';

interface Props {
  ids: string[];
}

/** The cards of up to 10 notes, marked as seen once, when they first arrive */
export const FeedPage = ({ ids }: Props) => {
  const { data } = useNotesQuery({ ids });
  const [markNotesSeen] = useMarkNotesSeenMutation();

  const isLoaded = !!data;

  useEffect(() => {
    // the result is ignored: unmarked notes only come back early next time
    if (isLoaded) {
      void markNotesSeen({ body: { ids } });
    }
  }, [isLoaded, ids, markNotesSeen]);

  return data?.data?.items.map((item) => (
    <NoteCard key={item.id} item={item} />
  ));
};
