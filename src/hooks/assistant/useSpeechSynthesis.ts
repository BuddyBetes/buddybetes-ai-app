import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from '@/hooks/use-toast';
import { browserTextToSpeech } from '@/services/browserSpeechServices';

// One silent sample. Playing it during a tap lets iOS play replies later without another tap.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

export const useSpeechSynthesis = () => {
  const [isPlayingResponse, setIsPlayingResponse] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const requestRef = useRef(0);
  const enabledRef = useRef(false);
  const lastSpokenRef = useRef('');
  const { toast } = useToast();

  /** Cut the current reply short, or drop one that is still loading. */
  const stopPlayback = useCallback(() => {
    requestRef.current += 1;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    finishRef.current?.();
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

  /** Speak a reply. Resolves once it has finished or been interrupted. */
  const playResponseAudio = async (text: string) => {
    if (!enabledRef.current || !text?.trim()) return;

    requestRef.current += 1;
    const request = requestRef.current;
    const isCurrent = () => request === requestRef.current;
    const spokenText = text.substring(0, 1000);
    lastSpokenRef.current = spokenText;

    try {
      const { data, error } = await supabase.functions.invoke('text-to-speech', {
        body: { text: spokenText, voice: 'nova' }
      });
      if (!isCurrent()) return;
      if (error || data?.error || !data?.audioContent) {
        throw new Error(error?.message || data?.error || 'No audio content received');
      }
      await playToEnd(`data:${data.mimeType || 'audio/wav'};base64,${data.audioContent}`);
    } catch (error) {
      if (!isCurrent()) return;
      console.error("Text-to-speech failed, using the browser voice:", error);
      setIsPlayingResponse(true);
      const spoken = await browserTextToSpeech(spokenText);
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
