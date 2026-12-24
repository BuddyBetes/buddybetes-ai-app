import React, { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useLogContext } from '@/context/LogContext';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import LogFields, { WhenFields } from './LogFields';
import { fromFormValues, hasLogContent, isGlucoseValid, toFormValues } from './logFormValues';

interface LogFormProps {
  onLogAdded: () => void;
  /** A scanned reading that still needs saving, in mg/dL. */
  initialGlucoseLevel?: number;
}

const LogForm: React.FC<LogFormProps> = ({ onLogAdded, initialGlucoseLevel }) => {
  const { addLog } = useLogContext();
  const { glucoseUnit } = useGlucoseUnit();
  const [isSaving, setIsSaving] = useState(false);
  const [values, setValues] = useState(() =>
    toFormValues({ glucoseLevel: initialGlucoseLevel }, glucoseUnit)
  );
  // Stays empty until someone picks another time, so the log gets the moment it was saved
  const [when, setWhen] = useState<{ date: string; time: string } | null>(null);
  const shownWhen = when ?? { date: format(new Date(), 'yyyy-MM-dd'), time: format(new Date(), 'HH:mm') };

  const canSave = hasLogContent(values) && isGlucoseValid(values.glucose) && !isSaving;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave) return;

    setIsSaving(true);
    const saved = await addLog({
      ...fromFormValues(values, glucoseUnit),
      timestamp: when ? new Date(`${when.date}T${when.time}`) : new Date(),
    });
    setIsSaving(false);
    if (saved) onLogAdded();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <LogFields
        values={values}
        onChange={(change) => setValues((previous) => ({ ...previous, ...change }))}
      />
      <WhenFields {...shownWhen} onChange={(change) => setWhen({ ...shownWhen, ...change })} />
      <Button type="submit" className="h-12 w-full text-base" disabled={!canSave}>
        {isSaving ? 'Saving...' : 'Save log'}
      </Button>
    </form>
  );
};

export default LogForm;
