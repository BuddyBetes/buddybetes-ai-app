import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import { MEAL_CONTEXT_LABELS, METHOD_LABELS } from '@/utils/logDisplay';
import FilterChip from './filters/FilterChip';
import { isGlucoseValid, LogFormValues } from './logFormValues';

const Field: React.FC<{ id: string; label: string; children: React.ReactNode }> = ({
  id,
  label,
  children,
}) => (
  <div className="min-w-0 space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
  </div>
);

const Choices = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value?: T;
  onChange: (value?: T) => void;
}) => (
  <div role="group" aria-label={label} className="space-y-1.5">
    <p className="text-sm font-medium leading-none">{label}</p>
    <div className="flex flex-wrap gap-2 pt-0.5">
      {(Object.keys(options) as T[]).map((option) => (
        <FilterChip
          key={option}
          selected={value === option}
          onClick={() => onChange(value === option ? undefined : option)}
        >
          {options[option]}
        </FilterChip>
      ))}
    </div>
  </div>
);

interface WhenFieldsProps {
  date: string;
  time: string;
  onChange: (change: { date?: string; time?: string }) => void;
}

export const WhenFields: React.FC<WhenFieldsProps> = ({ date, time, onChange }) => (
  <div className="grid grid-cols-2 gap-3">
    <Field id="date" label="Date">
      <Input
        id="date"
        type="date"
        required
        className="h-11 text-base"
        value={date}
        onChange={(event) => onChange({ date: event.target.value })}
      />
    </Field>
    <Field id="time" label="Time">
      <Input
        id="time"
        type="time"
        required
        className="h-11 text-base"
        value={time}
        onChange={(event) => onChange({ time: event.target.value })}
      />
    </Field>
  </div>
);

interface LogFieldsProps {
  values: LogFormValues;
  onChange: (change: Partial<LogFormValues>) => void;
}

/** The fields shared by "Add a log" and "Edit log". */
const LogFields: React.FC<LogFieldsProps> = ({ values, onChange }) => {
  const { glucoseUnit } = useGlucoseUnit();
  const glucoseOk = isGlucoseValid(values.glucose);
  const hasGlucose = values.glucose.trim() !== '';
  const hasFood = values.food.trim() !== '';
  const nutrition = [
    ['calories', 'Calories (kcal)'],
    ['carbs', 'Carbs (g)'],
    ['protein', 'Protein (g)'],
    ['fat', 'Fat (g)'],
  ] as const;
  const showNutrition = hasFood || nutrition.some(([key]) => values[key] !== '');

  return (
    <div className="space-y-5">
      <Field id="glucose" label={`Glucose (${glucoseUnit})`}>
        <Input
          id="glucose"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={!glucoseOk}
          aria-describedby={glucoseOk ? undefined : 'glucose-error'}
          className="h-14 text-2xl font-semibold tabular-nums md:text-2xl"
          value={values.glucose}
          onChange={(event) => onChange({ glucose: event.target.value })}
        />
        {!glucoseOk && (
          <p id="glucose-error" className="text-sm text-red-700">
            Enter a number, like {glucoseUnit === 'mmol/L' ? '6.7' : '120'}.
          </p>
        )}
      </Field>

      {hasGlucose && (
        <Choices
          label="Measured with"
          options={METHOD_LABELS}
          value={values.method}
          onChange={(method) => onChange({ method })}
        />
      )}

      <Field id="food" label="Food">
        <Input
          id="food"
          className="h-11 text-base"
          value={values.food}
          onChange={(event) => onChange({ food: event.target.value })}
        />
      </Field>

      {showNutrition && (
        <div className="grid grid-cols-2 gap-3">
          {nutrition.map(([key, label]) => (
            <Field key={key} id={key} label={label}>
              <Input
                id={key}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                className="h-11 text-base"
                value={values[key]}
                onChange={(event) => onChange({ [key]: event.target.value })}
              />
            </Field>
          ))}
        </div>
      )}

      {(hasGlucose || hasFood || values.mealContext) && (
        <Choices
          label="Meal timing"
          options={MEAL_CONTEXT_LABELS}
          value={values.mealContext}
          onChange={(mealContext) => onChange({ mealContext })}
        />
      )}

      <Field id="medication" label="Medication">
        <Input
          id="medication"
          className="h-11 text-base"
          value={values.medication}
          onChange={(event) => onChange({ medication: event.target.value })}
        />
      </Field>

      <Field id="exercise" label="Exercise">
        <Input
          id="exercise"
          className="h-11 text-base"
          value={values.exercise}
          onChange={(event) => onChange({ exercise: event.target.value })}
        />
      </Field>

      <Field id="notes" label="Notes">
        <Textarea
          id="notes"
          rows={3}
          className="text-base"
          value={values.notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      </Field>
    </div>
  );
};

export default LogFields;
