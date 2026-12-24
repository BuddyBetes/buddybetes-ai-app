import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { getPushSupport, isDeviceSubscribed, subscribeDevice, unsubscribeDevice } from '@/services/pushService';

export const MAX_REMINDERS = 6;
const DEFAULT_TIMES = ['08:00', '20:00'];

/** Times belong to the account. Turning reminders on or off belongs to the device. */
export const useLogReminders = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const userId = user?.id;
  const support = getPushSupport();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isOn, setIsOn] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isBlocked, setIsBlocked] = useState(() => support === 'ready' && Notification.permission === 'denied');
  const [times, setTimes] = useState<string[]>(DEFAULT_TIMES);

  const saveTimes = async (next: string[]) => {
    const { error } = await supabase.from('log_reminders').upsert({
      user_id: userId!,
      times: next,
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      // A time added just after it passed should wait for tomorrow
      done_until: new Date().toISOString(),
    });
    if (error) throw error;
  };

  useEffect(() => {
    if (!userId || support !== 'ready') return;
    let isCurrent = true;
    const load = async () => {
      try {
        const [{ data, error }, subscribed] = await Promise.all([
          supabase.from('log_reminders').select('times, time_zone').eq('user_id', userId).maybeSingle(),
          isDeviceSubscribed(userId),
        ]);
        if (error) throw error;
        if (!isCurrent) return;
        const saved = data?.times.map((time) => time.slice(0, 5));
        if (saved) setTimes(saved);
        setIsOn(subscribed);
        setIsLoaded(true);
        // Follow the phone when it moves to another time zone
        if (saved && subscribed && data.time_zone !== Intl.DateTimeFormat().resolvedOptions().timeZone) {
          await saveTimes(saved);
        }
      } catch (error) {
        console.error('Error loading reminders:', error);
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [userId, support]);

  const turnOn = async () => {
    // Must be the first thing after the tap, or iPhones refuse to ask
    const permission = await Notification.requestPermission();
    setIsBlocked(permission === 'denied');
    if (permission !== 'granted') return;
    const next = times.length ? times : DEFAULT_TIMES;
    await saveTimes(next);
    await subscribeDevice(userId!);
    setTimes(next);
    setIsOn(true);
  };

  const toggle = async (checked: boolean) => {
    if (!userId || isBusy) return;
    setIsBusy(true);
    try {
      if (checked) {
        await turnOn();
      } else {
        await unsubscribeDevice();
        setIsOn(false);
      }
    } catch (error) {
      console.error('Error changing reminders:', error);
      toast({
        title: checked ? "Couldn't turn on reminders" : "Couldn't turn off reminders",
        description: 'Check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsBusy(false);
    }
  };

  /** Resolves to true once the new times are saved. */
  const changeTimes = async (next: string[]): Promise<boolean> => {
    if (!userId) return false;
    const previous = times;
    const sorted = [...new Set(next)].sort();
    setTimes(sorted);
    try {
      await saveTimes(sorted);
      return true;
    } catch (error) {
      console.error('Error saving reminder times:', error);
      setTimes(previous);
      toast({ title: "Couldn't save that time", description: 'Check your connection and try again.', variant: 'destructive' });
      return false;
    }
  };

  return { support, isLoaded, isOn, isBusy, isBlocked, times, toggle, changeTimes };
};
