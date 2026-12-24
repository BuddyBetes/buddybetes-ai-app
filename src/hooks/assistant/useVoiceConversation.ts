import { useCallback, useEffect, useRef, useState } from 'react';
import { getMedia } from '@/utils/mediaPermissions';
import { blobToBase64 } from '@/services/speech/speechUtils';
import { supabaseSpeechToText } from '@/services/speech/supabaseSpeechServices';
import { SpeechDetector } from '@/services/speech/speechDetector';
import { encodeWav } from '@/services/speech/wavEncoder';

const QUIET_LIMIT_MS = 60_000;
const MUTED_LIMIT_MS = 180_000;
const ECHO_TAIL_MS = 200;
const MAX_FAILURES = 3;

const toWords = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** True when a "user" message is really the assistant's own voice picked up by the mic. */
const isEchoOf = (reply: string, heard: string) => {
  const spoken = new Set(toWords(reply));
  const words = toWords(heard);
  return words.length >= 3 && words.filter(word => spoken.has(word)).length / words.length >= 0.7;
};

export type VoicePhase = 'idle' | 'connecting' | 'listening' | 'hearing' | 'thinking' | 'speaking';

interface UseVoiceConversationProps {
  /** Handles one thing the user said. Resolves after the spoken reply ends or is interrupted. */
  onUtterance: (text: string) => Promise<void>;
  isPlayingResponse: boolean;
  lastSpokenRef: React.MutableRefObject<string>;
  stopPlayback: () => void;
  enablePlayback: () => void;
  disablePlayback: () => void;
}

interface Session {
  context: AudioContext;
  stream: MediaStream;
  detector: SpeechDetector;
  wakeLock: WakeLockSentinel | null;
}

/**
 * Runs a hands-free conversation: the mic stays open, a pause ends the user's
 * turn, the reply is spoken, and listening resumes by itself.
 */
export const useVoiceConversation = ({
  onUtterance,
  isPlayingResponse,
  lastSpokenRef,
  stopPlayback,
  enablePlayback,
  disablePlayback
}: UseVoiceConversationProps) => {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [muted, setMuted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const levelRef = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  const runRef = useRef(0); // changes whenever a session starts or ends, so late results are dropped
  const mutedRef = useRef(false);
  const quietMsRef = useRef(0);
  const failuresRef = useRef(0);
  const queuedRef = useRef(0);
  const heardTextRef = useRef('');
  const transcriptionsRef = useRef<Promise<void>>(Promise.resolve());
  const turnRef = useRef<Promise<void> | null>(null);
  const speakingRef = useRef(false);
  const interruptingRef = useRef(false); // the current speech began over a reply

  const onUtteranceRef = useRef(onUtterance);
  useEffect(() => {
    onUtteranceRef.current = onUtterance;
  });

  const end = useCallback((reason: string | null = null) => {
    runRef.current += 1;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      session.stream.getTracks().forEach(track => {
        track.onended = null;
        track.stop();
      });
      void session.context.close().catch(() => undefined);
      void session.wakeLock?.release().catch(() => undefined);
    }
    disablePlayback();
    levelRef.current = 0;
    mutedRef.current = false;
    setMuted(false);
    setNotice(reason);
    setPhase('idle');
  }, [disablePlayback]);

  const showWaitingPhase = useCallback(() => {
    if (sessionRef.current?.detector.isCollecting) setPhase('hearing');
    else setPhase(queuedRef.current > 0 ? 'thinking' : 'listening');
  }, []);

  /** Send everything heard so far, once the previous turn has wrapped up. */
  const sendHeardText = useCallback(async (run: number) => {
    if (turnRef.current) await turnRef.current;
    if (run !== runRef.current) return;
    // If the user paused mid-thought and carried on, wait and send it as one message.
    if (queuedRef.current > 0 || sessionRef.current?.detector.isCollecting) return;

    const text = heardTextRef.current.trim();
    heardTextRef.current = '';
    if (!text) {
      showWaitingPhase();
      return;
    }

    setNotice(null);
    setPhase('thinking');
    const turn = onUtteranceRef.current(text).catch(error => {
      console.error('Voice turn failed:', error);
    });
    turnRef.current = turn;
    await turn;
    if (turnRef.current === turn) turnRef.current = null;
    if (run !== runRef.current) return;

    const { detector } = sessionRef.current!;
    if (!detector.isCollecting) detector.reset(ECHO_TAIL_MS);
    quietMsRef.current = 0;
    showWaitingPhase();
  }, [showWaitingPhase]);

  const transcribe = useCallback(async (frames: Float32Array[], run: number, interruptedReply: string | null) => {
    const session = sessionRef.current;
    if (!session || run !== runRef.current) return;

    try {
      const audio = await blobToBase64(encodeWav(frames, session.context.sampleRate));
      const result = await supabaseSpeechToText({ audio, language: 'en', mimeType: 'audio/wav' });
      if (run !== runRef.current) return;
      failuresRef.current = 0;
      const text = result?.text ?? '';
      if (!interruptedReply || !isEchoOf(interruptedReply, text)) {
        heardTextRef.current = `${heardTextRef.current} ${text}`.trim();
      }
    } catch (error) {
      if (run !== runRef.current) return;
      console.error('Transcription failed:', error);
      failuresRef.current += 1;
      if (failuresRef.current >= MAX_FAILURES) {
        end("I can't reach BuddyBetes right now. Check your connection, then try again.");
        return;
      }
      setNotice("Sorry, I missed that. Could you say it again?");
    } finally {
      queuedRef.current -= 1;
    }

    void sendHeardText(run);
  }, [end, sendHeardText]);

  const handleFrame = useCallback((frame: Float32Array, run: number) => {
    const session = sessionRef.current;
    if (!session || run !== runRef.current) return;
    const { detector, context } = session;
    const busy = turnRef.current !== null && !speakingRef.current;

    if (!busy && !speakingRef.current && !detector.isCollecting && queuedRef.current === 0) {
      quietMsRef.current += (frame.length / context.sampleRate) * 1000;
      if (quietMsRef.current > (mutedRef.current ? MUTED_LIMIT_MS : QUIET_LIMIT_MS)) {
        end("I stopped listening because it went quiet.");
        return;
      }
    }

    // A turn that is being worked out can't be changed, so ignore the mic until the reply starts.
    // Speech that interrupted the previous reply is already being collected and carries on.
    if (mutedRef.current || (busy && !detector.isCollecting)) {
      levelRef.current = 0;
      return;
    }

    const event = detector.push(frame);
    levelRef.current = detector.level;
    if (!event) return;
    quietMsRef.current = 0;

    if (event.type === 'start') {
      interruptingRef.current = speakingRef.current;
      if (speakingRef.current) stopPlayback();
      setPhase('hearing');
    } else if (event.type === 'end') {
      setPhase('thinking');
      queuedRef.current += 1;
      const interruptedReply = interruptingRef.current ? lastSpokenRef.current : null;
      transcriptionsRef.current = transcriptionsRef.current.then(
        () => transcribe(event.frames, run, interruptedReply)
      );
    } else if (queuedRef.current === 0) {
      void sendHeardText(run);
    }
  }, [end, lastSpokenRef, sendHeardText, stopPlayback, transcribe]);

  const start = useCallback(async () => {
    if (sessionRef.current || phase === 'connecting') return;
    runRef.current += 1;
    const run = runRef.current;
    setNotice(null);
    setPhase('connecting');

    // Both need the tap that called this, so they come before anything async.
    enablePlayback();
    const context = new AudioContext();

    const stream = await getMedia('microphone', {
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });

    try {
      if (!stream || run !== runRef.current) throw new Error('No microphone');
      await context.resume();
      await context.audioWorklet.addModule(`${import.meta.env.BASE_URL}voice-capture-worklet.js`);
      if (run !== runRef.current) throw new Error('Session cancelled');
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop());
      void context.close().catch(() => undefined);
      if (run === runRef.current) {
        console.error('Could not start voice:', error);
        // getMedia already explains a missing or blocked microphone.
        end(stream ? "Voice couldn't start on this device. You can type instead." : null);
      }
      return;
    }

    const capture = new AudioWorkletNode(context, 'voice-capture');
    capture.port.onmessage = ({ data }) => handleFrame(data, run);
    context.createMediaStreamSource(stream).connect(capture).connect(context.destination);
    stream.getAudioTracks()[0].onended = () => end("The microphone was disconnected.");

    quietMsRef.current = 0;
    failuresRef.current = 0;
    queuedRef.current = 0;
    heardTextRef.current = '';
    transcriptionsRef.current = Promise.resolve();
    turnRef.current = null;
    const session: Session = {
      context,
      stream,
      detector: new SpeechDetector(context.sampleRate),
      wakeLock: null
    };
    sessionRef.current = session;
    setPhase('listening');

    // Keep the screen on, since a locked phone would end the conversation.
    const wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
    if (sessionRef.current === session) session.wakeLock = wakeLock ?? null;
    else void wakeLock?.release();
  }, [enablePlayback, end, handleFrame, phase]);

  const toggleMute = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    const next = !mutedRef.current;
    mutedRef.current = next;
    session.stream.getAudioTracks().forEach(track => { track.enabled = !next; });
    const wasCollecting = session.detector.isCollecting;
    session.detector.reset();
    levelRef.current = 0;
    quietMsRef.current = 0;
    setMuted(next);
    if (wasCollecting && queuedRef.current === 0) void sendHeardText(runRef.current);
  }, [sendHeardText]);

  useEffect(() => {
    speakingRef.current = isPlayingResponse;
    const detector = sessionRef.current?.detector;
    if (!detector) return;
    detector.setPlayback(isPlayingResponse);
    if (isPlayingResponse) {
      detector.reset();
      setPhase('speaking');
    }
  }, [isPlayingResponse]);

  // Never keep listening from the background.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && sessionRef.current) {
        end("I stopped listening while you were away.");
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [end]);

  useEffect(() => () => end(), [end]);

  return { phase, muted, notice, levelRef, start, end, toggleMute, interrupt: stopPlayback };
};
