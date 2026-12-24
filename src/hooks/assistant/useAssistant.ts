
import { useEffect } from 'react';
import { useUIState } from './useUIState';
import { useMessageHandling } from './useMessageHandling';
import { useSpeechSynthesis } from './useSpeechSynthesis';
import { useGlucoseLogging, TIME_GROUPS } from './glucose/useGlucoseLogging';
import { Message } from '@/types';

export const useAssistant = () => {
  const {
    mode,
    showWelcome,
    showScrollButton,
    messagesEndRef,
    handleStartSession,
    handleTextMode,
    handleVoiceMode,
    handleDismissWelcome,
    scrollToBottom,
    setShowScrollButton
  } = useUIState();

  const { playResponseAudio, ...playback } = useSpeechSynthesis();
  
  const {
    messages,
    input,
    isLoading,
    handleUserMessage,
    handleInputChange,
    handleSend,
    handleSpeechResult: originalHandleSpeechResult,
    setMessages
  } = useMessageHandling(playResponseAudio, mode);
  
  const {
    logCreated,
    askForTime,
    processGlucoseLogIntent,
    processViewLogsNavigation,
    handleLogCreated
  } = useGlucoseLogging(setMessages, playResponseAudio, mode);
  
  // Custom speech result handler that first checks for glucose logging intents
  const handleSpeechResult = async (text: string) => {
    // First check if this is a glucose logging intent
    const result = await processGlucoseLogIntent(text);
    
    // If it's not a glucose log, handle it with the regular flow,
    // which only needs to look for a log again if the first try failed
    if (result !== 'logged') {
      await originalHandleSpeechResult(text, result === 'not-a-log');
    }
  };

  // Handle log creation follow-up
  useEffect(() => {
    handleLogCreated();
  }, [logCreated]);
  
  // Initialize with welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          text: "Hi! I'm BuddyBetes. I can help answer questions and log your glucose readings. Just say things like 'log 120' or 'my glucose is 95 after dinner'.",
          type: 'assistant',
          timestamp: Date.now(),
          isNew: true
        }
      ]);
    }
  }, [messages.length, setMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  const handleSuggestionSelect = (suggestion: string) => {
    handleInputChange(suggestion);
  };

  // Process message with possible navigation logic
  const processMessage = (text: string) => {
    const shouldNavigate = processViewLogsNavigation(text);
    if (!shouldNavigate) {
      return handleUserMessage(text);
    }
  };

  return {
    mode,
    messages,
    input,
    isLoading,
    showWelcome,
    showScrollButton,
    playback,
    messagesEndRef,
    handleStartSession,
    handleTextMode,
    handleVoiceMode,
    handleInputChange,
    handleSuggestionSelect,
    handleDismissWelcome,
    handleSend: () => processMessage(input),
    handleSpeechResult,
    scrollToBottom,
    setShowScrollButton,
    logCreated,
    askForTime
  };
};

export { TIME_GROUPS };
