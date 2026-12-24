import React, { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { GlucoseLog } from '@/types/logs';
import { useLogContext } from '@/context/LogContext';
import { useGlucoseUnit } from '@/context/GlucoseUnitContext';
import LogFields, { WhenFields } from './LogFields';
import { fromFormValues, isGlucoseValid, toFormValues } from './logFormValues';

interface LogEditFormProps {
  log: GlucoseLog;
  onCancel: () => void;
  onComplete: () => void;
}

const LogEditForm: React.FC<LogEditFormProps> = ({ log, onCancel, onComplete }) => {
  const { updateLog } = useLogContext();
  const { glucoseUnit } = useGlucoseUnit();
  const [isSaving, setIsSaving] = useState(false);
  const [values, setValues] = useState(() => toFormValues(log, glucoseUnit));
  const [when, setWhen] = useState({
    date: format(log.timestamp, 'yyyy-MM-dd'),
    time: format(log.timestamp, 'HH:mm'),
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isGlucoseValid(values.glucose)) return;

    setIsSaving(true);
    const saved = await updateLog({
      ...log,
      ...fromFormValues(values, glucoseUnit, log),
      timestamp: new Date(`${when.date}T${when.time}`),
    });
    setIsSaving(false);
    if (saved) onComplete();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <WhenFields {...when} onChange={(change) => setWhen((previous) => ({ ...previous, ...change }))} />
      <LogFields
        values={values}
        onChange={(change) => setValues((previous) => ({ ...previous, ...change }))}
      />
      <div className="grid grid-cols-2 gap-3 pt-1">
        <Button type="button" variant="outline" className="h-11" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" className="h-11" disabled={isSaving || !isGlucoseValid(values.glucose)}>
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </form>
  );
};

export default LogEditForm;
