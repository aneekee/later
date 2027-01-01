import type { ReactNode } from 'react';

import { SheetContent } from '@/shared/components/ui/sheet';
import { useIsMobile } from '@/shared/hooks/use-mobile';

interface Props {
  children: ReactNode;
}

const focusSheetToKeepKeyboardClosed = (e: Event) => {
  e.preventDefault();
  (e.currentTarget as HTMLElement).focus();
};

export const SideSheetContent = ({ children }: Props) => {
  const isMobile = useIsMobile();

  return (
    <SheetContent
      side={isMobile ? 'bottom' : 'right'}
      className="gap-0 outline-none data-[side=bottom]:h-[90dvh] data-[side=bottom]:rounded-t-xl"
      onOpenAutoFocus={isMobile ? focusSheetToKeepKeyboardClosed : undefined}
    >
      {children}
    </SheetContent>
  );
};
