import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Keyboard, Mic, MicOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AIDisclaimer from '@/components/AIDisclaimer';
import BuddyFace from '@/components/voice/BuddyFace';
import VoiceTranscript from '@/components/voice/VoiceTranscript';
import { useSpeechSynthesis } from '@/hooks/assistant/useSpeechSynthesis';
import { useVoiceConversation, VoicePhase } from '@/hooks/assistant/useVoiceConversation';
import { Message } from '@/types';

interface VoiceModeProps {
  messages: Message[];
  playback: Omit<ReturnType<typeof useSpeechSynthesis>, 'playResponseAudio'>;
  onSpeechResult: (text: string) => Promise<void>;
  onTextMode: () => void;
}

const STATUS: Record<Exclude<VoicePhase, 'idle'> | 'muted', { label: string; hint: string }> = {
  connecting: { label: 'Turning on your mic', hint: 'Allow the microphone if you’re asked.' },
  listening: { label: 'I’m listening', hint: 'Just talk. I’ll answer when you pause.' },
  hearing: { label: 'I hear you', hint: 'Take your time.' },
  thinking: { label: 'Thinking', hint: 'One moment.' },
  speaking: { label: 'Answering', hint: 'Talk over me or tap my face to cut in.' },
  muted: { label: 'You’re muted', hint: 'Unmute when you want to talk.' }
};

interface ControlProps {
  label: string;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
  pressed?: boolean;
  disabled?: boolean;
}

const Control: React.FC<ControlProps> = ({ label, onClick, className, children, pressed, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={pressed}
    disabled={disabled}
    className="group flex w-20 flex-col items-center gap-2 text-sm font-medium text-gray-700 touch-manipulation focus-visible:outline-none disabled:opacity-50"
  >
    <span className={`flex h-14 w-14 items-center justify-center rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-buddy-700 group-focus-visible:ring-offset-2 ${className}`}>
      {children}
    </span>
    {label}
  </button>
);

const VoiceMode: React.FC<VoiceModeProps> = ({ messages, playback, onSpeechResult, onTextMode }) => {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const { phase, muted, notice, levelRef, start, end, toggleMute, interrupt } = useVoiceConversation({
    onUtterance: onSpeechResult,
    ...playback
  });

  const isActive = phase !== 'idle';
  const mood = muted && (phase === 'listening' || phase === 'hearing') ? 'muted' : phase;
  const conversation = startedAt === null ? [] : messages.filter(message => message.timestamp >= startedAt);
  const hasConversation = conversation.length > 0;

  const faceSize = hasConversation ? 'h-24 w-24' : 'aspect-square h-[clamp(5rem,20dvh,10rem)]';

  const handleStart = () => {
    setStartedAt(current => current ?? Date.now());
    void start();
  };

  return (
    <motion.div
      key="voice-mode"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex h-[calc(100dvh-6rem-var(--safe-area-top))] min-h-[31rem] w-full flex-col items-center"
    >
      {hasConversation && <VoiceTranscript messages={conversation} />}

      <div className={`flex w-full flex-col items-center text-center ${hasConversation ? 'pb-4 pt-6' : 'flex-1 justify-center'}`}>
        {phase === 'speaking' ? (
          <button
            type="button"
            onClick={interrupt}
            aria-label="Stop talking and listen"
            className="rounded-full touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-buddy-700 focus-visible:ring-offset-4"
          >
            <BuddyFace mood={mood} levelRef={levelRef} className={faceSize} />
          </button>
        ) : (
          <BuddyFace mood={mood} levelRef={levelRef} className={faceSize} />
        )}

        {mood === 'idle' ? (
          !hasConversation && (
            <>
              <h1 className="mt-6 text-2xl font-semibold text-gray-900">Let’s talk</h1>
              <p className="mt-2 max-w-xs text-base text-gray-600">
                Ask a question or say something like “log 120 after dinner”. I’ll answer when you pause, then keep listening.
              </p>
            </>
          )
        ) : (
          <>
            <h1 className={`${hasConversation ? 'mt-4' : 'mt-6'} text-xl font-semibold text-gray-900`}>{STATUS[mood].label}</h1>
            <p className="mt-1 text-base text-gray-600">{STATUS[mood].hint}</p>
          </>
        )}

        <p role="status" className={notice ? 'mt-4 max-w-xs text-base font-medium text-gray-900' : 'sr-only'}>
          {notice}
        </p>
      </div>

      {isActive ? (
        <div className="flex justify-center gap-6 pb-4 pt-2">
          <Control label="Type" onClick={onTextMode} className="bg-white text-gray-700 ring-1 ring-gray-300 group-hover:bg-gray-100">
            <Keyboard size={24} aria-hidden="true" />
          </Control>
          <Control
            label={muted ? 'Unmute' : 'Mute'}
            onClick={toggleMute}
            disabled={phase === 'connecting'}
            className={muted ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-300 group-hover:bg-gray-100'}
          >
            {muted ? <MicOff size={24} aria-hidden="true" /> : <Mic size={24} aria-hidden="true" />}
          </Control>
          <Control label="End" onClick={() => end()} className="bg-red-600 text-white group-hover:bg-red-700">
            <X size={24} aria-hidden="true" />
          </Control>
        </div>
      ) : (
        <div className="flex w-full max-w-xs flex-col items-center gap-2 pb-4">
          <Button
            onClick={handleStart}
            className="h-14 w-full rounded-full bg-buddy-600 text-lg font-medium text-white hover:bg-buddy-700"
          >
            {hasConversation ? 'Keep talking' : 'Start talking'}
          </Button>
          <Button variant="ghost" onClick={onTextMode} className="h-11 text-base text-gray-700">
            Type instead
          </Button>
          <p className="text-center text-sm text-gray-600">
            Your mic stays on until you tap End.
          </p>
        </div>
      )}

      <AIDisclaimer className="max-w-md px-4 pb-2 text-center text-xs" />
    </motion.div>
  );
};

export default VoiceMode;
