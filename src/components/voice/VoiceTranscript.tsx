import React, { useEffect, useRef } from 'react';
import { Message } from '@/types';

interface VoiceTranscriptProps {
  messages: Message[];
}

const VoiceTranscript: React.FC<VoiceTranscriptProps> = ({ messages }) => {
  const endRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  return (
    <div className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain" tabIndex={0} role="region" aria-label="Conversation">
      <ol className="flex min-h-full flex-col justify-end gap-4 py-4">
        {messages.map((message, index) => (
          <li
            key={`${message.timestamp}-${index}`}
            ref={index === messages.length - 1 ? endRef : undefined}
            className={message.type === 'user'
              ? 'max-w-[85%] self-end rounded-2xl rounded-br-md bg-buddy-50 px-4 py-2 text-base text-buddy-800'
              : 'max-w-[92%] self-start text-lg leading-relaxed text-gray-800'}
          >
            <span className="sr-only">{message.type === 'user' ? 'You: ' : 'BuddyBetes: '}</span>
            {message.text}
          </li>
        ))}
      </ol>
    </div>
  );
};

export default VoiceTranscript;
