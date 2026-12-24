import React from 'react';
import { ChevronRight, Dumbbell, LucideIcon, NotebookPen, Pill, Utensils } from 'lucide-react';
import { GlucoseLog } from '@/types/logs';
import {
  formatLogTime,
  formatNutrition,
  MEAL_CONTEXT_LABELS,
  METHOD_LABELS,
} from '@/utils/logDisplay';
import GlucoseReading from './GlucoseReading';

interface LogItemProps {
  log: GlucoseLog;
  onSelect: (log: GlucoseLog) => void;
}

const Line: React.FC<{ icon: LucideIcon; label: string; children: React.ReactNode }> = ({
  icon: Icon,
  label,
  children,
}) => (
  <div className="flex gap-2.5">
    <Icon className="mt-[3px] h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
    <div className="min-w-0 flex-1">
      <span className="sr-only">{label}: </span>
      {children}
    </div>
  </div>
);

const LogItem: React.FC<LogItemProps> = ({ log, onSelect }) => {
  const hasReading = log.glucoseLevel !== undefined;
  const nutrition = formatNutrition(log);
  const context = [
    log.mealContext && MEAL_CONTEXT_LABELS[log.mealContext],
    hasReading && log.glucoseMeasurementMethod && METHOD_LABELS[log.glucoseMeasurementMethod],
  ]
    .filter(Boolean)
    .join(' · ');
  const hasDetails = log.food || nutrition || log.medication || log.exercise || log.notes;

  return (
    <button
      type="button"
      onClick={() => onSelect(log)}
      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-gray-50 active:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-buddy-500"
    >
      <time
        dateTime={log.timestamp.toISOString()}
        className="w-[4.25rem] shrink-0 pt-[3px] text-sm tabular-nums text-gray-600"
      >
        {formatLogTime(log.timestamp)}
      </time>

      <div className="min-w-0 flex-1 space-y-2">
        {hasReading && (
          <div>
            <GlucoseReading mgdl={log.glucoseLevel!} />
            {context && <p className="mt-0.5 text-sm text-gray-600">{context}</p>}
          </div>
        )}

        {hasDetails && (
          <div className="space-y-1.5 text-[15px] leading-[22px] text-gray-900 [overflow-wrap:anywhere]">
            {(log.food || nutrition) && (
              <Line icon={Utensils} label="Food">
                {log.food && <p>{log.food}</p>}
                {(nutrition || (!hasReading && context)) && (
                  <p className="text-sm text-gray-600">
                    {[!hasReading && context, nutrition].filter(Boolean).join(' · ')}
                  </p>
                )}
              </Line>
            )}
            {log.medication && (
              <Line icon={Pill} label="Medication">
                {log.medication}
              </Line>
            )}
            {log.exercise && (
              <Line icon={Dumbbell} label="Exercise">
                {log.exercise}
              </Line>
            )}
            {log.notes && (
              <Line icon={NotebookPen} label="Notes">
                <p className="line-clamp-2 text-gray-600">{log.notes}</p>
              </Line>
            )}
          </div>
        )}

        {!hasReading && !hasDetails && <p className="text-[15px] text-gray-600">Empty log</p>}
      </div>

      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
    </button>
  );
};

export default LogItem;
