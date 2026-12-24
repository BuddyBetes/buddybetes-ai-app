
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
    handleSpeechResult,
    setMessages
  } = useMessageHandling(playResponseAudio, mode);
  
  const {
    logCreated,
    processViewLogsNavigation,
    handleLogCreated
  } = useGlucoseLogging();
  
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
    logCreated
  };
};

export { TIME_GROUPS };
