import React, { useState } from 'react';
import { format } from 'date-fns';
import { SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FilterPreset, LogFilters as LogFiltersType } from '@/types/filters';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import {
  GLUCOSE_CATEGORY_LABELS,
  MEAL_CONTEXT_LABELS,
  METHOD_LABELS,
  toDisplayGlucose,
} from '@/utils/logDisplay';
import LogFilterSheet from './LogFilterSheet';
import { CONTENT_FILTERS } from './contentFilters';

interface LogFiltersProps {
  filters: LogFiltersType;
  onFiltersChange: (filters: LogFiltersType) => void;
  activeFiltersCount: number;
  onClearAll: () => void;
  totalLogs: number;
  filteredCount: number;
  filterPresets: FilterPreset[];
}

const LogFilters: React.FC<LogFiltersProps> = ({
  filters,
  onFiltersChange,
  activeFiltersCount,
  onClearAll,
  totalLogs,
  filteredCount,
  filterPresets,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const { glucoseUnit } = useGlucoseUnit();

  // One removable tag per active filter
  const active: Array<{ key: string; label: string; without: Partial<LogFiltersType> }> = [];
  const { from, to } = filters.dateRange;
  const { min, max } = filters.glucoseRange;
  const day = (date: Date) => format(date, 'MMM d');
  const level = (mgdl: number) => toDisplayGlucose(mgdl, glucoseUnit);

  if (filters.quickDate) {
    const preset = filterPresets.find((p) => p.value === filters.quickDate);
    active.push({ key: 'quick', label: preset?.label ?? '', without: { quickDate: undefined } });
  } else if (from || to) {
    const label = from && to ? `${day(from)} to ${day(to)}` : from ? `From ${day(from)}` : `Until ${day(to!)}`;
    active.push({ key: 'dates', label, without: { dateRange: {} } });
  }
  if (filters.glucoseCategory?.length) {
    active.push({
      key: 'category',
      label: filters.glucoseCategory.map((c) => GLUCOSE_CATEGORY_LABELS[c]).join(', '),
      without: { glucoseCategory: undefined },
    });
  }
  if (min !== undefined || max !== undefined) {
    const label =
      min !== undefined && max !== undefined
        ? `${level(min)} to ${level(max)} ${glucoseUnit}`
        : min !== undefined
          ? `At least ${level(min)} ${glucoseUnit}`
          : `At most ${level(max!)} ${glucoseUnit}`;
    active.push({ key: 'range', label, without: { glucoseRange: {} } });
  }
  if (filters.mealContext?.length) {
    active.push({
      key: 'meal',
      label: filters.mealContext.map((c) => MEAL_CONTEXT_LABELS[c]).join(', '),
      without: { mealContext: undefined },
    });
  }
  if (filters.measurementMethod?.length) {
    active.push({
      key: 'method',
      label: filters.measurementMethod.map((m) => METHOD_LABELS[m]).join(', '),
      without: { measurementMethod: undefined },
    });
  }
  CONTENT_FILTERS.forEach(({ key, label }) => {
    if (filters[key] !== undefined) {
      active.push({
        key,
        label: `${filters[key] ? 'With' : 'Without'} ${label.toLowerCase()}`,
        without: { [key]: undefined },
      });
    }
  });

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">Logs</h1>
          <p className="min-h-5 text-sm text-gray-600" aria-live="polite">
            {totalLogs > 0 &&
              (activeFiltersCount > 0
                ? `${filteredCount} of ${totalLogs} logs`
                : `${totalLogs} ${totalLogs === 1 ? 'log' : 'logs'}`)}
          </p>
        </div>
        {totalLogs > 0 && (
          <Button variant="outline" className="h-11 gap-2 border-gray-300" onClick={() => setIsOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filter
          </Button>
        )}
      </div>

      {active.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {active.map(({ key, label, without }) => (
            <button
              key={key}
              type="button"
              aria-label={`Remove filter: ${label}`}
              onClick={() => onFiltersChange({ ...filters, ...without })}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-buddy-500 bg-buddy-50 px-3 text-left text-sm font-medium text-buddy-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-buddy-500 focus-visible:ring-offset-2"
            >
              {label}
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ))}
          {active.length > 1 && (
            <Button variant="ghost" className="h-11 px-3 text-gray-700" onClick={onClearAll}>
              Clear all
            </Button>
          )}
        </div>
      )}

      <LogFilterSheet
        open={isOpen}
        onOpenChange={setIsOpen}
        filters={filters}
        onFiltersChange={onFiltersChange}
        onClearAll={onClearAll}
        hasActiveFilters={activeFiltersCount > 0}
        filteredCount={filteredCount}
        filterPresets={filterPresets}
      />
    </div>
  );
};

export default LogFilters;
