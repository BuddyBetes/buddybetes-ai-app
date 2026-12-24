import React, { useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { FilterPreset, LogFilters } from '@/types/filters';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { convertGlucoseValue } from '@/utils/glucoseUtils';
import {
  GLUCOSE_CATEGORY_LABELS,
  GLUCOSE_HIGH,
  GLUCOSE_LOW,
  MEAL_CONTEXT_LABELS,
  METHOD_LABELS,
  toDisplayGlucose,
} from '@/utils/logDisplay';
import { cn } from '@/lib/utils';
import FilterChip from './FilterChip';
import { CONTENT_FILTERS } from './contentFilters';

interface FilterFieldsProps {
  filters: LogFilters;
  onFiltersChange: (filters: LogFilters) => void;
  filterPresets: FilterPreset[];
}

const toggle = <T,>(list: T[] | undefined, value: T): T[] | undefined => {
  const next = list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];
  return next.length > 0 ? next : undefined;
};

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <fieldset>
    <legend className="mb-2 text-[15px] font-semibold text-gray-900">{title}</legend>
    {children}
  </fieldset>
);

const FilterFields: React.FC<FilterFieldsProps> = ({ filters, onFiltersChange, filterPresets }) => {
  const { glucoseUnit } = useGlucoseUnit();
  const { from, to } = filters.dateRange;
  const [customDates, setCustomDates] = useState(Boolean(from || to));

  // Keep what was typed as text, so "7." isn't rewritten halfway through "7.5"
  const asText = (mgdl?: number) => (mgdl === undefined ? '' : toDisplayGlucose(mgdl, glucoseUnit));
  const [range, setRange] = useState({
    min: asText(filters.glucoseRange.min),
    max: asText(filters.glucoseRange.max),
  });

  const update = (change: Partial<LogFilters>) => onFiltersChange({ ...filters, ...change });

  const updateDate = (field: 'from' | 'to', value: string) => {
    const date = parseISO(value);
    update({
      quickDate: undefined,
      dateRange: { ...filters.dateRange, [field]: isValid(date) ? date : undefined },
    });
  };

  const updateRange = (field: 'min' | 'max', text: string) => {
    setRange((previous) => ({ ...previous, [field]: text }));
    const value = parseFloat(text);
    update({
      glucoseRange: {
        ...filters.glucoseRange,
        [field]: Number.isNaN(value) ? undefined : convertGlucoseValue(value, glucoseUnit, 'mg/dL'),
      },
    });
  };

  const low = toDisplayGlucose(GLUCOSE_LOW, glucoseUnit);
  const high = toDisplayGlucose(GLUCOSE_HIGH, glucoseUnit);
  const categoryHints = { low: `under ${low}`, normal: `${low} to ${high}`, high: `over ${high}` };

  return (
    <div className="space-y-6">
      <Group title="Date">
        <div className="flex flex-wrap gap-2">
          <FilterChip
            selected={!filters.quickDate && !customDates}
            onClick={() => {
              setCustomDates(false);
              update({ quickDate: undefined, dateRange: {} });
            }}
          >
            Any time
          </FilterChip>
          {filterPresets.map((preset) => (
            <FilterChip
              key={preset.value}
              selected={filters.quickDate === preset.value}
              onClick={() => {
                setCustomDates(false);
                update({ quickDate: preset.value as LogFilters['quickDate'], dateRange: {} });
              }}
            >
              {preset.label}
            </FilterChip>
          ))}
          <FilterChip
            selected={customDates}
            onClick={() => {
              setCustomDates(true);
              update({ quickDate: undefined });
            }}
          >
            Choose dates
          </FilterChip>
        </div>
        {customDates && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {(['from', 'to'] as const).map((field) => (
              <div key={field} className="min-w-0 space-y-1.5">
                <Label htmlFor={`filter-${field}`}>{field === 'from' ? 'From' : 'To'}</Label>
                <Input
                  id={`filter-${field}`}
                  type="date"
                  className="h-11 text-base"
                  value={filters.dateRange[field] ? format(filters.dateRange[field]!, 'yyyy-MM-dd') : ''}
                  onChange={(event) => updateDate(field, event.target.value)}
                />
              </div>
            ))}
          </div>
        )}
      </Group>

      <Group title={`Glucose (${glucoseUnit})`}>
        <div className="flex flex-wrap gap-2">
          {(['low', 'normal', 'high'] as const).map((category) => (
            <FilterChip
              key={category}
              selected={filters.glucoseCategory?.includes(category) ?? false}
              onClick={() => update({ glucoseCategory: toggle(filters.glucoseCategory, category) })}
            >
              {GLUCOSE_CATEGORY_LABELS[category]}{' '}
              <span className="font-normal text-gray-600">{categoryHints[category]}</span>
            </FilterChip>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {(['min', 'max'] as const).map((field) => (
            <div key={field} className="space-y-1.5">
              <Label htmlFor={`filter-${field}`}>{field === 'min' ? 'At least' : 'At most'}</Label>
              <Input
                id={`filter-${field}`}
                inputMode="decimal"
                className="h-11 text-base"
                value={range[field]}
                onChange={(event) => updateRange(field, event.target.value)}
              />
            </div>
          ))}
        </div>
      </Group>

      <Group title="Meal timing">
        <div className="flex flex-wrap gap-2">
          {(['before', 'after', 'fasting'] as const).map((context) => (
            <FilterChip
              key={context}
              selected={filters.mealContext?.includes(context) ?? false}
              onClick={() => update({ mealContext: toggle(filters.mealContext, context) })}
            >
              {MEAL_CONTEXT_LABELS[context]}
            </FilterChip>
          ))}
        </div>
      </Group>

      <Group title="Measured with">
        <div className="flex flex-wrap gap-2">
          {(['finger_prick', 'cgm'] as const).map((method) => (
            <FilterChip
              key={method}
              selected={filters.measurementMethod?.includes(method) ?? false}
              onClick={() => update({ measurementMethod: toggle(filters.measurementMethod, method) })}
            >
              {METHOD_LABELS[method]}
            </FilterChip>
          ))}
        </div>
      </Group>

      <Group title="Includes">
        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {CONTENT_FILTERS.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[15px] text-gray-900">{label}</span>
              <div role="group" aria-label={label} className="flex">
                {([
                  [undefined, 'Any'],
                  [true, 'With'],
                  [false, 'Without'],
                ] as const).map(([value, text]) => {
                  const selected = filters[key] === value;
                  return (
                    <button
                      key={text}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ [key]: value })}
                      className={cn(
                        'min-h-11 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-buddy-500',
                        selected
                          ? 'bg-buddy-50 font-medium text-buddy-700'
                          : 'text-gray-600 hover:text-gray-900'
                      )}
                    >
                      {text}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Group>
    </div>
  );
};

interface LogFilterSheetProps extends FilterFieldsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
  filteredCount: number;
}

const LogFilterSheet: React.FC<LogFilterSheetProps> = ({
  open,
  onOpenChange,
  onClearAll,
  hasActiveFilters,
  filteredCount,
  ...fields
}) => {
  const isMobile = useIsMobile();
  const [resetCount, setResetCount] = useState(0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={cn(
          'flex flex-col gap-0 p-0',
          isMobile ? 'max-h-[88dvh] rounded-t-2xl' : 'w-full sm:max-w-md'
        )}
      >
        <SheetHeader className="px-5 pb-4 pt-5 text-left">
          <SheetTitle>Filter logs</SheetTitle>
          <SheetDescription className="sr-only">The list updates as you choose.</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-1">
          <FilterFields key={resetCount} {...fields} />
        </div>

        <div className="flex gap-3 border-t border-gray-200 px-5 pb-[calc(var(--safe-area-bottom)+1rem)] pt-3">
          <Button
            variant="outline"
            className="h-11 flex-1"
            disabled={!hasActiveFilters}
            onClick={() => {
              onClearAll();
              setResetCount((count) => count + 1);
            }}
          >
            Clear all
          </Button>
          <Button
            className="h-11 flex-1 bg-buddy-500 text-white hover:bg-buddy-600"
            onClick={() => onOpenChange(false)}
          >
            Show {filteredCount} {filteredCount === 1 ? 'log' : 'logs'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default LogFilterSheet;
