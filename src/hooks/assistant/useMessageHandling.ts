
import { useState, useEffect, useRef } from 'react';
import { Message } from '@/types';
import { useMessagePersistence } from './useMessagePersistence';
import { useAssistantResponse } from './useAssistantResponse';
import { useDirectGlucoseLogging } from './useDirectGlucoseLogging';
import { isClearlyNotALog } from '@/utils/logIntent';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

export const useMessageHandling = (
  playResponseAudio?: (text: string) => Promise<void>,
  currentMode?: 'voice' | 'text'
) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const isBusyRef = useRef(false);
  const [input, setInput] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  
  const { user } = useAuth();
  const { conversationId, saveMessageToSupabase } = useMessagePersistence();
  const { requestAssistantResponse } = useAssistantResponse();
  const { processGlucoseLog } = useDirectGlucoseLogging();
  
  // Load past messages
  useEffect(() => {
    if (user && conversationId && !isInitialized) {
      const loadMessages = async () => {
        try {
          const { data, error } = await supabase
            .from('assistant_messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .order('timestamp', { ascending: true });
            
          if (error) {
            console.error('Error loading messages:', error);
            return;
          }
          
          if (data && data.length > 0) {
            const loadedMessages: Message[] = data.map(msg => {
              let nutritionalInfo = undefined;
              if (msg.nutritional_info) {
                const info = msg.nutritional_info as any;
                nutritionalInfo = {
                  name: info.name || '',
                  calories: info.calories || '',
                  carbs: info.carbs || '',
                  details: info.details || ''
                };
              }
              
              // Ensure we have a valid timestamp
              // For consistent handling, always convert to milliseconds since epoch
              const parsedDate = msg.timestamp ? new Date(msg.timestamp) : new Date();
              const timestamp = parsedDate.getTime();
              
              return {
                text: msg.content,
                type: msg.message_type as 'user' | 'assistant',
                timestamp: timestamp,
                nutritionalInfo
              };
            });
            
            // Keep anything the user sent while the older messages were loading
            setMessages(prev => {
              const firstSent = prev.findIndex(msg => msg.type === 'user');
              const sent = firstSent === -1 ? [] : prev.slice(firstSent);
              const sentTimes = new Set(sent.map(msg => msg.timestamp));
              return [...loadedMessages.filter(msg => !sentTimes.has(msg.timestamp)), ...sent];
            });
            setIsInitialized(true);
          } else if (!isInitialized) {
            // If no messages, add welcome message with current timestamp
            const currentTimestamp = Date.now();
            const welcomeMessage: Message = {
              text: "Hi! I'm BuddyBetes. I can help answer questions and log your glucose readings. Just say things like 'log 120' or 'my glucose is 95 after dinner'.",
              type: 'assistant',
              timestamp: currentTimestamp
            };
            setMessages(prev => prev.some(msg => msg.type === 'user') ? prev : [welcomeMessage]);
            setIsInitialized(true);
            void saveMessageToSupabase(welcomeMessage, conversationId);
          }
        } catch (error) {
          console.error('Error loading conversation:', error);
        }
      };
      
      loadMessages();
    }
  }, [user, conversationId, isInitialized]);
  
  const handleUserMessage = async (message: string, skipLogParsing = false) => {
    if (!message.trim() || isBusyRef.current) return;
    isBusyRef.current = true;
    try {
      await processUserMessage(message, skipLogParsing);
    } finally {
      isBusyRef.current = false;
    }
  };
  
  const processUserMessage = async (message: string, skipLogParsing: boolean) => {
    // In voice mode the open mic would pick this sound up
    if (currentMode !== 'voice') {
      const audio = new Audio('/message-sent.mp3');
      audio.volume = 0.2;
      audio.play().catch(e => console.log('Audio play error:', e));
    }
    
    // Show the message straight away. Saving runs in the background so it never holds up the reply.
    const newMessage: Message = {
      text: message,
      type: 'user',
      timestamp: Date.now(),
      isNew: true
    };
    // Only this visit's messages, so an old chat doesn't steer a new one
    const history = messages.filter(msg => msg.isNew);
    setMessages(prev => [...prev, newMessage]);
    setIsLoading(true);
    setInput('');
    if (conversationId) {
      void saveMessageToSupabase(newMessage, conversationId);
    }

    try {
      // Checking for a log takes an AI call, so skip it for greetings and plain questions
      const isGlucoseLog = !skipLogParsing && !isClearlyNotALog(message) && await processGlucoseLog(
        message,
        setMessages,
        playResponseAudio,
        currentMode || 'text',
        saveMessageToSupabase,
        conversationId
      );

      if (!isGlucoseLog) {
        await requestAssistantResponse(
          message,
          history,
          setMessages,
          playResponseAudio,
          currentMode || 'text',
          saveMessageToSupabase,
          conversationId
        );
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleInputChange = (value: string) => {
    setInput(value);
  };
  
  const handleSend = () => {
    handleUserMessage(input);
  };
  
  const handleSpeechResult = async (text: string, skipLogParsing = false) => {
    await handleUserMessage(text, skipLogParsing);
  };
  
  return {
    messages,
    input,
    isLoading,
    handleUserMessage,
    handleInputChange,
    handleSend,
    handleSpeechResult,
    setMessages
  };
};
