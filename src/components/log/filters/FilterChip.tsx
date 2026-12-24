import React from 'react';
import { cn } from '@/lib/utils';

interface FilterChipProps {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const FilterChip: React.FC<FilterChipProps> = ({ selected, onClick, children }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      'min-h-11 rounded-lg border px-3.5 py-2 text-[15px] leading-5 transition-colors',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-buddy-500 focus-visible:ring-offset-2',
      selected
        ? 'border-buddy-500 bg-buddy-50 font-medium text-buddy-700'
        : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
    )}
  >
    {children}
  </button>
);

export default FilterChip;
