import React from 'react';
import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import {
  GLUCOSE_CATEGORY_LABELS,
  GlucoseCategory,
  getGlucoseCategory,
  toDisplayGlucose,
} from '@/utils/logDisplay';
import { cn } from '@/lib/utils';

const STATUS: Record<GlucoseCategory, { icon: typeof Check; className: string }> = {
  low: { icon: ArrowDown, className: 'text-red-700' },
  normal: { icon: Check, className: 'text-buddy-600' },
  high: { icon: ArrowUp, className: 'text-orange-700' },
};

interface GlucoseReadingProps {
  mgdl: number;
  large?: boolean;
}

/** The value, its unit, and a word and arrow for the range, so color is never the only cue. */
const GlucoseReading: React.FC<GlucoseReadingProps> = ({ mgdl, large }) => {
  const { glucoseUnit } = useGlucoseUnit();
  const category = getGlucoseCategory(mgdl);
  const { icon: Icon, className } = STATUS[category];

  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span className="whitespace-nowrap">
        <span
          className={cn(
            'font-semibold tabular-nums tracking-tight text-gray-900',
            large ? 'text-5xl' : 'text-2xl leading-7'
          )}
        >
          {toDisplayGlucose(mgdl, glucoseUnit)}
        </span>
        <span className="ml-1.5 text-sm text-gray-600">{glucoseUnit}</span>
      </span>
      <span className={cn('inline-flex items-center gap-1 text-sm font-medium', className)}>
        <Icon className="h-3.5 w-3.5 shrink-0 self-center" strokeWidth={2.5} aria-hidden="true" />
        {GLUCOSE_CATEGORY_LABELS[category]}
      </span>
    </p>
  );
};

export default GlucoseReading;
