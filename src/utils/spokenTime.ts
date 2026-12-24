/** A time mentioned in a message, as `parse-voice-input` returns it. Date and clock are in the user's own time zone. */
export interface SpokenTime {
  minutesAgo?: number | null;
  /** "YYYY-MM-DD" */
  date?: string | null;
  /** "HH:mm", 24-hour */
  clock?: string | null;
  /** True for vague times like "this morning". */
  approximate?: boolean;
}

/**
 * Works out the moment a mentioned time points to. Never returns a time in the future.
 * Returns null when there is no usable time.
 */
export const resolveSpokenTime = (when: SpokenTime | null | undefined, now: Date): Date | null => {
  if (!when) return null;

  if (typeof when.minutesAgo === 'number' && when.minutesAgo > 0) {
    const time = new Date(now.getTime() - when.minutesAgo * 60 * 1000);
    return Number.isNaN(time.getTime()) ? null : time;
  }

  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(when.date ?? '');
  const clock = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(when.clock ?? '');
  if (!date && !clock) return null;

  const time = new Date(now);
  if (date) {
    time.setFullYear(Number(date[1]), Number(date[2]) - 1, Number(date[3]));
    // Rejects dates that don't exist, such as February 30
    if (time.getDate() !== Number(date[3])) return null;
  }
  if (clock) time.setHours(Number(clock[1]), Number(clock[2]), 0, 0);
  if (time <= now) return time;

  // "This morning" said at 7am, or a clock a few minutes ahead
  const isToday = time.toDateString() === now.toDateString();
  if (!isToday || when.approximate || time.getTime() - now.getTime() < 10 * 60 * 1000) return now;

  // "At 11:30pm" said just after midnight means the night before
  time.setDate(time.getDate() - 1);
  return time;
};
