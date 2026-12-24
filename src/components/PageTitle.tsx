import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface PageTitleProps {
  children: React.ReactNode;
  /** Shows a back button that goes to this path. */
  backTo?: string;
}

const PageTitle: React.FC<PageTitleProps> = ({ children, backTo }) => {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-1">
      {backTo && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back"
          className="-ml-3 h-11 w-11"
          onClick={() => navigate(backTo)}
        >
          <ChevronLeft className="!size-6" aria-hidden="true" />
        </Button>
      )}
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">{children}</h1>
    </div>
  );
};

export default PageTitle;
