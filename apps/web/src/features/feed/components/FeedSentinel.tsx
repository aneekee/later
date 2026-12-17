import { useEffect, useRef, type RefObject } from 'react';

interface Props {
  rootRef: RefObject<HTMLElement | null>;
  onVisible: () => void;
}

/** Calls onVisible when it enters the scroll container's viewport, or is there from the start */
export const FeedSentinel = ({ rootRef, onVisible }: Props) => {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onVisible();
        }
      },
      { root: rootRef.current },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [rootRef, onVisible]);

  return <div ref={sentinelRef} className="h-px" aria-hidden="true" />;
};
