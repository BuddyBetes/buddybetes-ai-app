
import { useState, useRef } from 'react';
import { parseVoiceInput } from '@/services/voiceParsingService';
import { useLogContext } from '@/context/LogContext';
import { useToast } from '@/hooks/use-toast';
import { isClearlyNotALog } from '@/utils/logIntent';

/** 'not-a-log' means the message was read fine but had nothing to log. */
export type LogIntentResult = 'logged' | 'not-a-log' | 'failed';

export const useGlucoseProcessor = (
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  playResponseAudio: ((text: string) => Promise<void>) | undefined,
  mode: 'voice' | 'text'
) => {
  const { addLog } = useLogContext();
  const { toast } = useToast();
  const [askForTime, setAskForTime] = useState(false);
  const pendingLogRef = useRef<any>(null);

  // Process voice input for glucose logging
  const processGlucoseLogIntent = async (text: string): Promise<LogIntentResult> => {
    // Greetings and plain questions skip the AI check, unless we just asked when a reading was taken
    if (!pendingLogRef.current && isClearlyNotALog(text)) return 'not-a-log';

    try {
      // Use the AI parsing service instead of regex
      const parsedData = await parseVoiceInput(text);
      
      if (parsedData.error) {
        console.error("Error from parsing service:", parsedData.error);
        return 'failed';
      }
      
      // Handle food logging
      if (parsedData.isFoodLog && parsedData.food) {
        console.log("Food logging intent detected by AI parser!");
        
        // Create a new log with just food information
        const newLog = {
          timestamp: new Date(),
          food: parsedData.food,
          notes: parsedData.notes || "",
          // Set undefined for food-only entries (not 0)
          glucoseLevel: undefined,
          mealContext: (parsedData.mealContext || "after") as "before" | "after" | "fasting"
        };
        
        console.log("Creating new food log:", newLog);
        await addLog(newLog);
        
        toast({
          title: "Food Logged",
          description: `Food entry "${parsedData.food}" added successfully.`,
          duration: 3000
        });
        
        const confirmationMessage = `Added food entry: ${parsedData.food}`;
        
        setMessages(prev => [
          ...prev,
          {
            text: text,
            type: 'user',
            timestamp: Date.now(),
            isNew: true
          },
          {
            text: confirmationMessage,
            type: 'assistant',
            timestamp: Date.now(),
            isNew: true
          }
        ]);
        
        if (mode === 'voice' && playResponseAudio) {
          await playResponseAudio(confirmationMessage);
        }
        
        return 'logged';
      }
      
      // Handle glucose logging
      if (parsedData.isGlucoseLog && parsedData.glucoseLevel) {
        console.log("Glucose logging intent detected by AI parser!");
        
        // Check if time information is missing
        const timeSpecified = text.includes("now") || 
                             text.includes("just now") || 
                             text.includes("a moment ago") || 
                             text.includes("minutes ago") || 
                             text.includes("hours ago") ||
                             text.match(/at \d{1,2}:\d{2}/i);
        
        if (!timeSpecified) {
          setAskForTime(true);
          pendingLogRef.current = parsedData;
          
          // Ask for time information
          const timeQuestion = `When was this ${parsedData.glucoseLevel} mg/dL reading taken?`;
          
          setMessages(prev => [
            ...prev,
            {
              text: text,
              type: 'user',
              timestamp: Date.now(),
              isNew: true
            },
            {
              text: timeQuestion,
              type: 'assistant',
              timestamp: Date.now(),
              isNew: true
            }
          ]);
          
          if (mode === 'voice' && playResponseAudio) {
            await playResponseAudio(timeQuestion);
          }
          
          return 'logged';
        }
        
        await createGlucoseLog(parsedData, text);
        return 'logged';
      } else if (askForTime && pendingLogRef.current) {
        // Process time response for pending log
        setAskForTime(false);
        const timeInfo = text;
        const logInfo = pendingLogRef.current;
        
        const newLog = {
          timestamp: new Date(),
          glucoseLevel: logInfo.glucoseLevel,
          food: logInfo.food || "",
          mealContext: (logInfo.mealContext || "after") as "before" | "after" | "fasting",
          notes: `${logInfo.notes || ""} Time: ${timeInfo}`.trim()
        };
        
        console.log("Creating new glucose log with time info:", newLog);
        await addLog(newLog);
        
        pendingLogRef.current = null;
        
        toast({
          title: "Log Added",
          description: `Glucose reading of ${logInfo.glucoseLevel} mg/dL added.`,
          duration: 3000
        });
        
        const confirmationMessage = `Added ${logInfo.glucoseLevel} mg/dL to logs. Time noted.`;
        
        setMessages(prev => [
          ...prev,
          {
            text: text,
            type: 'user',
            timestamp: Date.now(),
            isNew: true
          },
          {
            text: confirmationMessage,
            type: 'assistant',
            timestamp: Date.now(),
            isNew: true
          }
        ]);
        
        if (mode === 'voice' && playResponseAudio) {
          await playResponseAudio(confirmationMessage);
        }
        
        return 'logged';
      }
    } catch (error) {
      console.error("Error processing voice input:", error);
      return 'failed';
    }
    
    return 'not-a-log';
  };

  // Create glucose log from extracted information
  const createGlucoseLog = async (parsedData: any, text: string): Promise<void> => {
    const newLog = {
      timestamp: new Date(),
      glucoseLevel: parsedData.glucoseLevel,
      food: parsedData.food || "",
      mealContext: (parsedData.mealContext || "after") as "before" | "after" | "fasting",
      notes: parsedData.notes || ""
    };
    
    console.log("Creating new glucose log:", newLog);
    await addLog(newLog);
    
    toast({
      title: "Log Added",
      description: `Glucose reading of ${parsedData.glucoseLevel} mg/dL added.`,
      duration: 3000
    });
    
    const confirmationMessage = `Added ${parsedData.glucoseLevel} mg/dL to logs.${
      parsedData.mealContext ? ` Context: ${parsedData.mealContext} meal.` : ''
    }${
      parsedData.food ? ` Food: ${parsedData.food}.` : ''
    }`;
    
    setMessages(prev => [
      ...prev,
      {
        text: text,
        type: 'user',
        timestamp: Date.now(),
        isNew: true
      },
      {
        text: confirmationMessage,
        type: 'assistant',
        timestamp: Date.now(),
        isNew: true
      }
    ]);
    
    if (mode === 'voice' && playResponseAudio) {
      await playResponseAudio(confirmationMessage);
    }
  }

  return {
    askForTime,
    processGlucoseLogIntent
  };
};
