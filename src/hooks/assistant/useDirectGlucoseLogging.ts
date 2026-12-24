import { parseVoiceInput } from '@/services/voiceParsingService';
import { useLogContext } from '@/context/LogContext';
import { Message } from '@/types';

export const useDirectGlucoseLogging = () => {
  const { addLog } = useLogContext();

  /**
   * Saves a reading or meal if the message has one, for typed and spoken messages alike.
   * Resolves to true once the message is dealt with, so the assistant doesn't also answer it.
   * The caller has already shown the message.
   */
  const processGlucoseLog = async (
    message: string,
    setMessages: React.Dispatch<React.SetStateAction<Message[]>>,
    playResponseAudio: ((text: string) => Promise<void>) | undefined,
    currentMode: 'voice' | 'text',
    saveMessageToSupabase: (message: Message, conversationId: string) => Promise<void>,
    conversationId: string | null
  ): Promise<boolean> => {
    const parsedData = await parseVoiceInput(message);
    
    if (parsedData.error) {
      console.error("Error from parsing service:", parsedData.error);
      return false;
    }

    const { food, mealContext, notes } = parsedData;
    const glucoseLevel = parsedData.glucoseLevel || undefined;
    const hasReading = parsedData.isGlucoseLog && !!glucoseLevel;
    const hasMeal = parsedData.isFoodLog && !!food;
    if (!hasReading && !hasMeal) return false;

    // Save first. A reading must never wait on a follow-up question.
    const saved = await addLog({
      timestamp: new Date(),
      glucoseLevel,
      food: food || "",
      // Don't guess the meal timing of a reading that came without a meal
      mealContext: mealContext || (food ? "after" : undefined),
      notes: notes || ""
    });

    const what = [glucoseLevel && `${glucoseLevel} mg/dL`, food].filter(Boolean).join(' with ');
    let reply = `Added ${what} to your log.`;
    if (!saved) {
      reply = `I couldn't save ${what}. Check your connection and try again.`;
    } else if (!food && mealContext !== 'fasting') {
      reply += " If you ate something, tell me and I'll add that too.";
    }

    const assistantMessage: Message = { 
      text: reply, 
      type: 'assistant',
      timestamp: Date.now(),
      isNew: true
    };
    setMessages(prev => [...prev, assistantMessage]);

    if (conversationId) {
      void saveMessageToSupabase(assistantMessage, conversationId);
    }

    if (currentMode === 'voice' && playResponseAudio) {
      await playResponseAudio(reply);
    }

    return true;
  };

  return {
    processGlucoseLog
  };
};
