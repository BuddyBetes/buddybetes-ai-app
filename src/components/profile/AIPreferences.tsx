import React, { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { rowClass } from './SettingsList';

/** The dashboard reads this choice the next time it loads insights. */
const AIPreferences = () => {
  const [isTagalog, setIsTagalog] = useState(() => localStorage.getItem('preferTagalog') === 'true');

  const handleChange = (checked: boolean) => {
    setIsTagalog(checked);
    localStorage.setItem('preferTagalog', String(checked));
  };

  return (
    <label className={`${rowClass} cursor-pointer`}>
      AI insights in Tagalog
      <Switch checked={isTagalog} onCheckedChange={handleChange} />
    </label>
  );
};

export default AIPreferences;
