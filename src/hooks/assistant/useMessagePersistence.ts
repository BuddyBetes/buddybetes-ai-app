
import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { Message } from '@/types';
import { useAuth } from '@/context/AuthContext';

export const useMessagePersistence = () => {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const loadConversation = async () => {
      if (!user) return;
      
      try {
        const { data: conversationData, error: conversationError } = await supabase
          .from('assistant_conversations')
          .select('id, conversation_id')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1);
          
        if (conversationError) {
          console.error('Error fetching conversation:', conversationError);
          return;
        }
        
        if (conversationData && conversationData.length > 0) {
          setConversationId(conversationData[0].id);
        } else {
          // No conversation found, create a new one
          const { data: newConv, error: createError } = await supabase
            .from('assistant_conversations')
            .insert({
              user_id: user.id,
              conversation_id: `conv-${Date.now()}`
            })
            .select('id')
            .single();
            
          if (createError) {
            console.error('Error creating conversation:', createError);
            return;
          }
          
          setConversationId(newConv.id);
        }
      } catch (error) {
        console.error('Error in loadConversation:', error);
      }
    };
    
    // useMessageHandling loads the messages once it has the conversation
    void loadConversation();
  }, [user]);
  
  const saveMessageToSupabase = async (message: Message, convId: string) => {
    if (!user || !convId) return;
    
    try {
      // Ensure we're working with a numeric timestamp
      const timestampNum = typeof message.timestamp === 'string' 
        ? parseInt(message.timestamp, 10) 
        : (message.timestamp || Date.now());
      
      // Convert to ISO string for database storage
      const timestamp = new Date(timestampNum).toISOString();
      
      const messageData = {
        conversation_id: convId,
        message_type: message.type,
        content: message.text,
        nutritional_info: message.nutritionalInfo ? {
          name: message.nutritionalInfo.name,
          calories: message.nutritionalInfo.calories,
          carbs: message.nutritionalInfo.carbs,
          details: message.nutritionalInfo.details
        } : null,
        timestamp: timestamp
      };
      
      const { error } = await supabase
        .from('assistant_messages')
        .insert(messageData);
        
      if (error) {
        console.error('Error saving message:', error);
      }
      
      // Update the conversation's updated_at timestamp
      await supabase
        .from('assistant_conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', convId);
        
    } catch (error) {
      console.error('Error saving message to Supabase:', error);
    }
  };

  return {
    conversationId,
    saveMessageToSupabase,
  };
};
