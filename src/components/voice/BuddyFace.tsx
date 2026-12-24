import React, { useEffect, useRef } from 'react';
import type { VoicePhase } from '@/hooks/assistant/useVoiceConversation';
import './BuddyFace.css';

interface BuddyFaceProps {
  mood: VoicePhase | 'muted';
  levelRef: React.MutableRefObject<number>;
  className?: string;
}

/** The BuddyBetes logo, drawn as shapes so the eyes can react to the conversation. */
const BuddyFace: React.FC<BuddyFaceProps> = ({ mood, levelRef, className }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const followsVoice = mood === 'listening' || mood === 'hearing';

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !followsVoice) return;

    let shown = 0;
    let request = 0;
    const update = () => {
      // Speech usually measures between 0.01 and 0.2
      const target = Math.min(1, Math.sqrt(levelRef.current * 5));
      shown += (target - shown) * 0.25;
      svg.style.setProperty('--level', shown.toFixed(3));
      request = requestAnimationFrame(update);
    };
    request = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(request);
      svg.style.setProperty('--level', '0');
    };
  }, [followsVoice, levelRef]);

  return (
    <svg ref={svgRef} viewBox="0 0 512 512" data-mood={mood} className={`buddy-face ${className ?? ''}`} aria-hidden="true">
      {followsVoice && <circle className="buddy-face__ring" cx="257" cy="304" r="230" />}
      <path
        className="buddy-face__body"
        d="M60 304V16C60 7 70 2 78 7L220 101Q229 108 240 107A198 198 0 1 1 60 304Z"
      />
      <circle cx="257" cy="305" r="131" fill="#fff" />
      <g className="buddy-face__eyes">
        <circle className="buddy-face__eye" cx="192" cy="304" r="34" />
        <circle className="buddy-face__eye" cx="322" cy="304" r="34" />
      </g>
    </svg>
  );
};

export default BuddyFace;
