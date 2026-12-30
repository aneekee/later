import type { ReactNode } from 'react';

import { SheetContent } from '@/shared/components/ui/sheet';
import { useIsMobile } from '@/shared/hooks/use-mobile';

interface Props {
  children: ReactNode;
}

/**
 * The content of a sheet that opens at the right side, or on a phone from the bottom and
 * nearly as tall as the screen. Render it straight inside `Sheet`, also while it's closed
 */
export const SideSheetContent = ({ children }: Props) => {
  // here and not in the sheet's children, which mount when it opens: the hook returns
  // false on its first render, so on a phone the sheet would start to open at the right
  const isMobile = useIsMobile();

  return (
    <SheetContent
      side={isMobile ? 'bottom' : 'right'}
      className="gap-0 outline-none data-[side=bottom]:h-[90dvh] data-[side=bottom]:rounded-t-xl"
      onOpenAutoFocus={(e) => {
        // on a phone the search field would get the focus and open the keyboard
        if (isMobile) {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }
      }}
    >
      {children}
    </SheetContent>
  );
};
