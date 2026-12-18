import { FEED_PAGE_SIZE } from '../const/feed.constants';

export const splitIntoPages = (ids: string[]) =>
  Array.from({ length: Math.ceil(ids.length / FEED_PAGE_SIZE) }, (_, i) =>
    ids.slice(i * FEED_PAGE_SIZE, (i + 1) * FEED_PAGE_SIZE),
  );
