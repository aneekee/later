import type { GetNotesSuccessResponse } from '@later/types';

/**
 * Removes a deleted note from the loaded pages, mutates the cache draft
 */
export const removeFeedItem = (
  pages: GetNotesSuccessResponse[],
  noteId: string,
) => {
  pages.forEach((page) => {
    if (!page.data) {
      return;
    }

    page.data.items = page.data.items.filter((item) => item.id !== noteId);
  });
};
