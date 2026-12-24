import React from 'react';
import { SheetContent } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

/** Slides up from the bottom on phones and in from the right on larger screens. */
const AdaptiveSheetContent: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className,
  children,
}) => {
  const isMobile = useIsMobile();

  return (
    <SheetContent
      side={isMobile ? 'bottom' : 'right'}
      className={cn(
        'overflow-y-auto',
        isMobile
          ? 'max-h-[88dvh] rounded-t-2xl px-5 pb-[calc(var(--safe-area-bottom)+1.5rem)]'
          : 'w-full sm:max-w-md',
        className
      )}
    >
      {children}
    </SheetContent>
  );
};

export default AdaptiveSheetContent;
