
import React from 'react';
import { AnimatePresence } from 'framer-motion';
import Layout from '../components/Layout';
import { useAssistant, TIME_GROUPS } from '../hooks/assistant/useAssistant';
import { useAssistantNavigation } from '@/hooks/assistant/useAssistantNavigation';
import { useSchedulingIntent } from '@/hooks/assistant/useSchedulingIntent';
import AppHeader from '@/components/AppHeader';
import VoiceMode from '@/components/assistant/VoiceMode';
import TextMode from '@/components/assistant/TextMode';
import BackToLogButton from '@/components/assistant/BackToLogButton';

const Assistant = () => {
  const {
    mode,
    messages,
    input,
    isLoading,
    showWelcome,
    showScrollButton,
    messagesEndRef,
    handleStartSession,
    handleTextMode,
    handleVoiceMode,
    handleInputChange,
    handleSuggestionSelect,
    handleDismissWelcome,
    handleSend,
    handleSpeechResult,
    scrollToBottom,
    playback
  } = useAssistant();

  const { fromAddLog, schedulingIntent } = useAssistantNavigation();
  
  useSchedulingIntent(
    schedulingIntent,
    mode,
    isLoading,
    handleStartSession,
    handleInputChange,
    handleSend,
    handleVoiceMode
  );
  
  return (
    <Layout>
      <AppHeader />
      <div className="mx-auto h-full flex flex-col w-full max-w-3xl">
        {/* Back Button (when coming from Add Log) */}
        <BackToLogButton visible={fromAddLog} />

        <AnimatePresence mode="wait">
          {mode === 'voice' ? (
            <VoiceMode
              messages={messages}
              playback={playback}
              onSpeechResult={handleSpeechResult}
              onTextMode={handleTextMode}
            />
          ) : (
            <TextMode
              messages={messages}
              input={input}
              isLoading={isLoading}
              showWelcome={showWelcome}
              showScrollButton={showScrollButton}
              timeGroups={TIME_GROUPS}
              isPlayingResponse={playback.isPlayingResponse}
              messagesEndRef={messagesEndRef}
              onDismissWelcome={handleDismissWelcome}
              onScrollToBottom={scrollToBottom}
              onInputChange={handleInputChange}
              onSend={handleSend}
              onSuggestionSelect={handleSuggestionSelect}
              onVoiceMode={handleVoiceMode}
            />
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
};

export default Assistant;
