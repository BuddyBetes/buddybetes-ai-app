import React from 'react';
import * as RadioGroup from '@radix-ui/react-radio-group';
import { cn } from '@/lib/utils';

interface SegmentedControlProps<T extends string> {
  label: string;
  options: { value: T; label: string; accessibleLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** One choice out of a few short ones, all visible at once. */
const SegmentedControl = <T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) => (
  <RadioGroup.Root
    aria-label={label}
    value={value}
    onValueChange={(next) => onChange(next as T)}
    className={cn('flex rounded-lg bg-gray-100 p-1', className)}
  >
    {options.map((option) => (
      <RadioGroup.Item
        key={option.value}
        value={option.value}
        aria-label={option.accessibleLabel}
        className="h-10 min-w-0 flex-1 rounded-md px-2 text-[15px] font-medium text-gray-600 transition-colors hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-white data-[state=checked]:text-gray-900 data-[state=checked]:shadow-sm"
      >
        {option.label}
      </RadioGroup.Item>
    ))}
  </RadioGroup.Root>
);

export default SegmentedControl;
