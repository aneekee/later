import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

interface Props {
  scrollRef: RefObject<HTMLElement | null>;
  // the notes of the loaded pages, the deleted ones too: they keep their place in the count
  loadedCount: number;
}

/**
 * Estimates the Scrolled notes from the scroll position: the share of the
 * cards wrapper above the bottom of the scroll area, times the loaded notes.
 */
export const useFeedScrollCounter = ({ scrollRef, loadedCount }: Props) => {
  const [cards, setCards] = useState<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(0);
  const scrolledRef = useRef(scrolled);

  // the wrapper mounts after the first page loads, so the effect is keyed on it;
  // a layout effect, so a new visit never paints the previous visit's count
  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root || !cards) {
      return;
    }

    const measure = () => {
      const areaBottom = root.getBoundingClientRect().bottom;
      const rect = cards.getBoundingClientRect();
      const ratio =
        rect.height > 0
          ? Math.min(Math.max((areaBottom - rect.top) / rect.height, 0), 1)
          : 0;
      const next = Math.round(loadedCount * ratio);

      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setScrolled(next);
      }
    };

    let frame = 0;
    const onScroll = () => {
      if (frame) {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    // fires on an appended page, a deleted card or a card changing height,
    // and on the scroll area changing height (e.g. resizing the window)
    const observer = new ResizeObserver(measure);
    observer.observe(cards);
    observer.observe(root);
    root.addEventListener('scroll', onScroll, { passive: true });
    measure();

    return () => {
      root.removeEventListener('scroll', onScroll);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [scrollRef, cards, loadedCount]);

  return { scrolled, cardsRef: setCards };
};
