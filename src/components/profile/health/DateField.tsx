import React from 'react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import HealthDataFormField from './HealthDataFormField';

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
}

const DateField: React.FC<DateFieldProps> = ({ value, onChange }) => (
  <HealthDataFormField label="Birthdate">
    <Input
      id="birthdate_input"
      name="birthdate_input"
      type="date"
      aria-label="Birthdate"
      max={format(new Date(), 'yyyy-MM-dd')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </HealthDataFormField>
);

export default DateField;
