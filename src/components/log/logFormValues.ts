import { GlucoseLog } from '@/types/logs';
import { GlucoseUnit } from '@/types/global';
import { convertGlucoseValue } from '@/utils/glucoseUtils';
import { toDisplayGlucose } from '@/utils/logDisplay';

export interface LogFormValues {
  glucose: string;
  mealContext?: GlucoseLog['mealContext'];
  method?: GlucoseLog['glucoseMeasurementMethod'];
  food: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  medication: string;
  exercise: string;
  notes: string;
}

const text = (value?: string | number | null) => value?.toString() ?? '';

export const toFormValues = (log: Partial<GlucoseLog>, unit: GlucoseUnit): LogFormValues => ({
  glucose: log.glucoseLevel === undefined ? '' : toDisplayGlucose(log.glucoseLevel, unit),
  mealContext: log.mealContext,
  method: log.glucoseMeasurementMethod,
  food: text(log.food),
  calories: text(log.calories),
  protein: text(log.protein),
  carbs: text(log.carbs),
  fat: text(log.fat),
  medication: text(log.medication),
  exercise: text(log.exercise),
  notes: text(log.notes),
});

const parseGlucose = (value: string) => {
  const trimmed = value.trim().replace(',', '.');
  return trimmed === '' ? undefined : Number(trimmed);
};

export const isGlucoseValid = (value: string) => {
  const glucose = parseGlucose(value);
  return glucose === undefined || (Number.isFinite(glucose) && glucose > 0);
};

/** At least one thing worth saving. Nutrition or meal timing alone is not a log. */
export const hasLogContent = (values: LogFormValues) =>
  [values.glucose, values.food, values.medication, values.exercise, values.notes].some((v) => v.trim());

export const fromFormValues = (
  values: LogFormValues,
  unit: GlucoseUnit,
  original?: GlucoseLog
): Omit<GlucoseLog, 'id' | 'timestamp'> => {
  const glucose = parseGlucose(values.glucose);
  // Untouched readings keep the stored number, since converting back from mmol/L would round it
  const untouched = original && values.glucose === toFormValues(original, unit).glucose;
  const number = (value: string) => (value.trim() === '' ? undefined : Number(value));

  return {
    glucoseLevel: untouched
      ? original.glucoseLevel
      : glucose === undefined
        ? undefined
        : convertGlucoseValue(glucose, unit, 'mg/dL'),
    mealContext: values.mealContext,
    glucoseMeasurementMethod: glucose === undefined ? undefined : values.method,
    food: values.food.trim() || undefined,
    calories: number(values.calories),
    protein: number(values.protein),
    carbs: number(values.carbs),
    fat: number(values.fat),
    medication: values.medication.trim() || undefined,
    exercise: values.exercise.trim() || undefined,
    notes: values.notes.trim() || undefined,
  };
};
