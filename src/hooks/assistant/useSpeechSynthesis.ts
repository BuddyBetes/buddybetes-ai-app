import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from '@/hooks/use-toast';
import { browserTextToSpeech } from '@/services/browserSpeechServices';
import { splitForSpeech } from '@/services/speech/splitForSpeech';

// One silent sample. Playing it during a tap lets iOS play replies later without another tap.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

/** Get the audio for one part of a reply. */
const fetchSpeech = async (text: string): Promise<string> => {
  const { data, error } = await supabase.functions.invoke('text-to-speech', {
    body: { text, voice: 'nova' }
  });
  if (error || data?.error || !data?.audioContent) {
    throw new Error(error?.message || data?.error || 'No audio content received');
  }
  return `data:${data.mimeType || 'audio/wav'};base64,${data.audioContent}`;
};

export const useSpeechSynthesis = () => {
  const [isPlayingResponse, setIsPlayingResponse] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const requestRef = useRef(0);
  const stopWaitingRef = useRef<(() => void) | null>(null);
  const enabledRef = useRef(false);
  const lastSpokenRef = useRef('');
  const { toast } = useToast();

  /** Cut the current reply short, or drop one that is still loading. */
  const stopPlayback = useCallback(() => {
    requestRef.current += 1;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    finishRef.current?.();
    stopWaitingRef.current?.();
    setIsPlayingResponse(false);
  }, []);

  /** Allow spoken replies. Call this from a tap. */
  const enablePlayback = useCallback(() => {
    enabledRef.current = true;
    if (!audioRef.current) audioRef.current = new Audio();
    audioRef.current.src = SILENT_WAV;
    audioRef.current.play().catch(() => undefined);
  }, []);

  const disablePlayback = useCallback(() => {
    enabledRef.current = false;
    stopPlayback();
  }, [stopPlayback]);

  useEffect(() => disablePlayback, [disablePlayback]);

  const playToEnd = (src: string) =>
    new Promise<void>((resolve, reject) => {
      const audio = audioRef.current;
      if (!audio) {
        reject(new Error('No audio player'));
        return;
      }
      const finish = () => {
        finishRef.current = null;
        audio.onended = null;
        audio.onerror = null;
      };
      finishRef.current = () => { finish(); resolve(); };
      audio.onended = () => finishRef.current?.();
      audio.onerror = () => { finish(); reject(new Error('Audio playback failed')); };
      audio.src = src;
      audio.play().then(
        () => { if (finishRef.current) setIsPlayingResponse(true); },
        (error) => { if (finishRef.current) { finish(); reject(error); } }
      );
    });

  /**
   * Speak a reply. Resolves once it has finished or been interrupted.
   * Making the audio is the slowest step, so the first sentence plays while the rest is prepared.
   */
  const playResponseAudio = async (text: string) => {
    if (!enabledRef.current || !text?.trim()) return;

    requestRef.current += 1;
    const request = requestRef.current;
    const isCurrent = () => request === requestRef.current;
    const spokenText = text.substring(0, 1000);
    lastSpokenRef.current = spokenText;

    const parts = splitForSpeech(spokenText);
    const stopped = new Promise<null>(resolve => { stopWaitingRef.current = () => resolve(null); });
    let index = 0;

    try {
      let upcoming = fetchSpeech(parts[0]);
      for (; index < parts.length; index++) {
        const audio = upcoming;
        if (index + 1 < parts.length) {
          upcoming = fetchSpeech(parts[index + 1]);
          upcoming.catch(() => undefined); // handled when its turn comes
        }
        const src = await Promise.race([audio, stopped]);
        if (!src || !isCurrent()) return;
        await playToEnd(src);
        if (!isCurrent()) return;
      }
    } catch (error) {
      if (!isCurrent()) return;
      console.error("Text-to-speech failed, using the browser voice:", error);
      setIsPlayingResponse(true);
      const spoken = await browserTextToSpeech(parts.slice(index).join(' '));
      if (isCurrent() && !spoken) {
        toast({
          title: "Couldn't play that reply",
          description: "You can still read it on screen.",
          variant: "destructive"
        });
      }
    } finally {
      if (isCurrent()) setIsPlayingResponse(false);
    }
  };

  return {
    isPlayingResponse,
    lastSpokenRef,
    playResponseAudio,
    stopPlayback,
    enablePlayback,
    disablePlayback
  };
};
