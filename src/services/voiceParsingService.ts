
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { SpokenTime } from '@/utils/spokenTime';

interface ParsedVoiceData {
  isGlucoseLog: boolean;
  isFoodLog: boolean;
  glucoseLevel: number | null;
  food: string | null;
  mealContext: "before" | "after" | "fasting" | null;
  notes: string | null;
  /** The time mentioned in the message, if any. */
  when: SpokenTime | null;
  error?: string;
}

export const parseVoiceInput = async (message: string, now: Date): Promise<ParsedVoiceData> => {
  try {
    const { data, error } = await supabase.functions.invoke('parse-voice-input', {
      body: { message, localTime: format(now, "yyyy-MM-dd'T'HH:mm") }
    });

    if (error) {
      console.error("Error invoking parse-voice-input function:", error);
      throw new Error(`Error parsing voice input: ${error.message}`);
    }

    // Ensure we have a valid response format
    return {
      isGlucoseLog: !!data.isGlucoseLog,
      isFoodLog: !!data.isFoodLog,
      glucoseLevel: data.glucoseLevel !== undefined ? data.glucoseLevel : null,
      food: data.food || null,
      mealContext: data.mealContext || null,
      notes: data.notes || null,
      when: data.when || null
    };
  } catch (error) {
    console.error("Error in parseVoiceInput:", error);
    // Return a default structure on error
    return {
      isGlucoseLog: false,
      isFoodLog: false,
      glucoseLevel: null,
      food: null,
      mealContext: null,
      notes: null,
      when: null,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
};
