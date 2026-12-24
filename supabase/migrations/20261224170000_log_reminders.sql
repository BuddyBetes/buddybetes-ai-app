-- Reminders to log, sent as push notifications by the send-log-reminders function.

CREATE TABLE public.log_reminders (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Local clock times in time_zone
  times time[] NOT NULL CHECK (cardinality(times) BETWEEN 1 AND 6),
  -- The check fails for unknown zones, which would otherwise break the send for everyone
  time_zone text NOT NULL CHECK (timezone(time_zone, timestamptz '2026-01-01 00:00:00+00') IS NOT NULL),
  -- Reminders up to this moment are sent or skipped
  done_until timestamptz NOT NULL DEFAULT now()
);

-- One row per device that gets reminders
CREATE TABLE public.push_subscriptions (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL CHECK (endpoint LIKE 'https://%' AND length(endpoint) <= 2048),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, endpoint)
);

ALTER TABLE public.log_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.log_reminders, public.push_subscriptions TO authenticated;
GRANT ALL ON public.log_reminders, public.push_subscriptions TO service_role;

CREATE POLICY "Users manage their own reminders" ON public.log_reminders
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage their own devices" ON public.push_subscriptions
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Marks every due reminder as done and returns the devices to notify.
-- A reminder is due for 15 minutes, so a late cron run still sends it but an outage doesn't cause old ones.
CREATE FUNCTION public.claim_due_log_reminders()
RETURNS TABLE (endpoint text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH due AS (
    SELECT r.user_id, max(slot.at) AS at
    FROM public.log_reminders r
    CROSS JOIN LATERAL unnest(r.times) AS t(clock)
    -- Yesterday covers a reminder set just before midnight
    CROSS JOIN LATERAL (VALUES (0), (1)) AS d(days_ago)
    CROSS JOIN LATERAL (
      SELECT (((now() AT TIME ZONE r.time_zone)::date - d.days_ago) + t.clock) AT TIME ZONE r.time_zone AS at
    ) AS slot
    WHERE slot.at <= now()
      AND slot.at > now() - interval '15 minutes'
      AND slot.at > r.done_until
    GROUP BY r.user_id
  ), claimed AS (
    UPDATE public.log_reminders r
    SET done_until = now()
    FROM due
    WHERE r.user_id = due.user_id AND r.done_until < due.at
    RETURNING r.user_id, due.at
  )
  SELECT s.endpoint
  FROM claimed
  JOIN public.push_subscriptions s ON s.user_id = claimed.user_id
  -- No need to remind someone who logged in the hour before
  WHERE NOT EXISTS (
    SELECT 1 FROM public.glucose_logs g
    WHERE g.user_id = claimed.user_id
      AND g.timestamp BETWEEN claimed.at - interval '1 hour' AND now()
  );
$$;

REVOKE ALL ON FUNCTION public.claim_due_log_reminders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_log_reminders() TO service_role;

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- The key below is the app's public key, the same one the web app ships with.
SELECT cron.schedule(
  'send-log-reminders',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://zjqiikollqinafveesvo.supabase.co/functions/v1/send-log-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqcWlpa29sbHFpbmFmdmVlc3ZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI0ODQ2NjgsImV4cCI6MjA1ODA2MDY2OH0.njFCQeI6Z02X1FGlPUIEz6ueP6HMQ4PcO1-NQyXwxhI"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
