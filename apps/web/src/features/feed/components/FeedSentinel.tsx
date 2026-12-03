import { useEffect, useRef, type RefObject } from 'react';

interface Props {
  rootRef: RefObject<HTMLElement | null>;
  pageCount: number;
  onVisible: () => void;
}

/**
 * Calls onVisible every time the sentinel enters the scroll container viewport,
 * and after each page if it's still there. An observer reports only changes,
 * so a new one is created for each page.
 */
export const FeedSentinel = ({ rootRef, pageCount, onVisible }: Props) => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onVisibleRef.current = onVisible;
  }, [onVisible]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onVisibleRef.current();
        }
      },
      { root: rootRef.current },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [rootRef, pageCount]);

  return <div ref={sentinelRef} className="h-px" aria-hidden="true" />;
};
