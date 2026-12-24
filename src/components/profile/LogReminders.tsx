import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { MAX_REMINDERS, useLogReminders } from '@/hooks/useLogReminders';
import { SettingsList, rowClass } from './SettingsList';

const formatTime = (time: string) =>
  new Date(`2000-01-01T${time}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** The first free hour after the last reminder. */
const nextFreeTime = (times: string[]) => {
  const start = times.length ? Number(times[times.length - 1].slice(0, 2)) + 1 : 8;
  for (let i = 0; i < 24; i++) {
    const time = `${String((start + i) % 24).padStart(2, '0')}:00`;
    if (!times.includes(time)) return time;
  }
  return '08:00';
};

const TimeRow: React.FC<{ time: string; onChange: (time: string) => void; onRemove?: () => void }> = ({
  time,
  onChange,
  onRemove,
}) => {
  const [draft, setDraft] = useState(time);
  useEffect(() => setDraft(time), [time]);

  // Saved on blur, because the time picker reports every step while it's being changed
  const save = () => {
    if (!draft) setDraft(time);
    else if (draft !== time) onChange(draft);
  };

  return (
    <div className={cn(rowClass, 'py-1')}>
      <input
        type="time"
        aria-label={`Reminder at ${formatTime(time)}`}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        className="h-11 rounded-lg bg-transparent text-base text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${formatTime(time)} reminder`}
          className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

const LogReminders = () => {
  const { support, isLoaded, isOn, isBusy, isBlocked, times, toggle, changeTimes } = useLogReminders();

  if (support === 'needs-install') {
    return (
      <SettingsList footer="To get reminders on iPhone or iPad, tap Share, then Add to Home Screen, and open BuddyBetes from there.">
        <div className={rowClass}>
          Log reminders
          <Switch checked={false} disabled aria-label="Log reminders" />
        </div>
      </SettingsList>
    );
  }
  if (support !== 'ready' || !isLoaded) return null;

  const footer = isBlocked
    ? "Notifications are blocked for BuddyBetes. Allow them in your phone or browser settings, then come back here."
    : isOn
      ? "Skipped if you logged something in the hour before."
      : "Get a notification on this device when it's time to log.";

  return (
    <SettingsList footer={footer}>
      <label className={`${rowClass} cursor-pointer`}>
        Log reminders
        <Switch checked={isOn} disabled={isBusy || isBlocked} onCheckedChange={toggle} />
      </label>
      {isOn &&
        times.map((time) => (
          <TimeRow
            key={time}
            time={time}
            onChange={(next) => changeTimes(times.map((other) => (other === time ? next : other)))}
            onRemove={times.length > 1 ? () => changeTimes(times.filter((other) => other !== time)) : undefined}
          />
        ))}
      {isOn && times.length < MAX_REMINDERS && (
        <button
          type="button"
          onClick={() => changeTimes([...times, nextFreeTime(times)])}
          className={cn(
            rowClass,
            'justify-start gap-2 font-medium text-buddy-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
          )}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Add a time
        </button>
      )}
    </SettingsList>
  );
};

export default LogReminders;
