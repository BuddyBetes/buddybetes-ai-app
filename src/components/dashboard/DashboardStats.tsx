import React from 'react';
import { useNavigate } from 'react-router-dom';
import { subDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import GlucoseReading from '@/components/log/GlucoseReading';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { GlucoseLog } from '@/types/logs';
import {
  MEAL_CONTEXT_LABELS,
  formatLogDay,
  formatLogTime,
  toDisplayGlucose,
} from '@/utils/logDisplay';

interface DashboardStatsProps {
  /** Newest first. */
  logs: GlucoseLog[];
  isLoading: boolean;
  logsToday: number;
}

const formatWhen = (date: Date) => `${formatLogDay(date)}, ${formatLogTime(date)}`;

const DashboardStats: React.FC<DashboardStatsProps> = ({ logs, isLoading, logsToday }) => {
  const navigate = useNavigate();
  const { glucoseUnit } = useGlucoseUnit();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Loading your latest reading"
        className="h-64 animate-pulse rounded-xl border border-gray-200 bg-white motion-reduce:animate-none"
      />
    );
  }

  const readings = logs.filter((log) => log.glucoseLevel !== undefined);
  const latest = readings[0];
  const weekAgo = subDays(new Date(), 7);
  const lastWeek = readings.filter((log) => log.timestamp >= weekAgo);
  const average =
    lastWeek.length > 0
      ? Math.round(lastWeek.reduce((sum, log) => sum + log.glucoseLevel!, 0) / lastWeek.length)
      : undefined;
  const lastMeal = logs.find((log) => log.food?.trim());

  const details: [string, string][] = [
    [
      '7-day average',
      average === undefined ? 'No readings' : `${toDisplayGlucose(average, glucoseUnit)} ${glucoseUnit}`,
    ],
    ['Logs today', String(logsToday)],
  ];

  return (
    <section aria-label="Latest glucose" className="rounded-xl border border-gray-200 bg-white">
      <div className="p-4 sm:p-5">
        <h2 className="text-[15px] font-medium text-gray-600">Latest glucose</h2>
        {latest ? (
          <>
            <div className="mt-1.5">
              <GlucoseReading mgdl={latest.glucoseLevel!} large />
            </div>
            <p className="mt-2 text-[15px] text-gray-600">
              {[
                formatWhen(latest.timestamp),
                latest.mealContext && MEAL_CONTEXT_LABELS[latest.mealContext],
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </>
        ) : (
          <div className="mt-2 space-y-4">
            <p className="text-[17px] text-gray-900">No glucose readings yet.</p>
            <Button className="h-11 px-5 text-[15px]" onClick={() => navigate('/add-log')}>
              Add a reading
            </Button>
          </div>
        )}
      </div>

      <dl className="divide-y divide-gray-200 border-t border-gray-200 px-4 text-[15px] sm:px-5">
        {details.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-gray-600">{label}</dt>
            <dd className="font-medium tabular-nums text-gray-900">{value}</dd>
          </div>
        ))}
        {lastMeal && (
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="shrink-0 text-gray-600">Last meal</dt>
            <dd className="min-w-0 text-right">
              <span className="line-clamp-2 font-medium text-gray-900">{lastMeal.food}</span>
              <span className="text-sm text-gray-600">{formatWhen(lastMeal.timestamp)}</span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
};

export default DashboardStats;
