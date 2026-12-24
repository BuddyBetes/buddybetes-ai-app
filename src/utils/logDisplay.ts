import { format, isToday, isYesterday } from 'date-fns';
import { GlucoseLog } from '@/types/logs';
import { GlucoseUnit } from '@/types/global';
import { convertGlucoseValue } from '@/utils/glucoseUtils';

export type GlucoseCategory = 'low' | 'normal' | 'high';

// Stored readings are always in mg/dL.
export const GLUCOSE_LOW = 70;
export const GLUCOSE_HIGH = 180;

export const getGlucoseCategory = (mgdl: number): GlucoseCategory =>
  mgdl < GLUCOSE_LOW ? 'low' : mgdl > GLUCOSE_HIGH ? 'high' : 'normal';

export const GLUCOSE_CATEGORY_LABELS: Record<GlucoseCategory, string> = {
  low: 'Low',
  normal: 'In range',
  high: 'High',
};

export const MEAL_CONTEXT_LABELS: Record<NonNullable<GlucoseLog['mealContext']>, string> = {
  before: 'Before meal',
  after: 'After meal',
  fasting: 'Fasting',
};

export const METHOD_LABELS: Record<NonNullable<GlucoseLog['glucoseMeasurementMethod']>, string> = {
  finger_prick: 'Finger prick',
  cgm: 'CGM',
};

export const toDisplayGlucose = (mgdl: number, unit: GlucoseUnit): string => {
  const value = convertGlucoseValue(mgdl, 'mg/dL', unit);
  return unit === 'mmol/L' ? value.toFixed(1) : String(value);
};

export const formatLogTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const formatLogDay = (date: Date) => {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return format(date, sameYear ? 'EEEE, MMMM d' : 'EEEE, MMMM d, yyyy');
};

/** Groups logs by the day they happened in the person's own time zone, newest first. */
export const groupLogsByDay = (logs: GlucoseLog[]) => {
  const days = new Map<string, GlucoseLog[]>();
  [...logs]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .forEach((log) => {
      const key = format(log.timestamp, 'yyyy-MM-dd');
      days.set(key, [...(days.get(key) ?? []), log]);
    });
  return [...days.entries()].map(([key, dayLogs]) => ({ key, logs: dayLogs }));
};

/** "742 kcal · 96 g carbs · 38 g protein · 21 g fat", leaving out anything not recorded. */
export const formatNutrition = (log: GlucoseLog) =>
  [
    log.calories !== undefined && `${Math.round(log.calories)} kcal`,
    log.carbs !== undefined && `${Math.round(log.carbs)} g carbs`,
    log.protein !== undefined && `${Math.round(log.protein)} g protein`,
    log.fat !== undefined && `${Math.round(log.fat)} g fat`,
  ]
    .filter((part): part is string => Boolean(part))
    .map((part) => part.replace(/ /g, '\u00a0')) // keep "38 g protein" on one line
    .join(' · ');
