import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  geminiGenerateContent,
  GEMINI_TTS_MODEL,
  base64ToBytes,
  bytesToBase64,
  pcmToWav,
  describeGeminiError,
} from "../_shared/gemini.ts";
import { rejectSignedOut } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Max-Age': '86400',
};

// Map the previously used OpenAI voice names onto Gemini prebuilt voices so
// existing callers keep working without any frontend change.
const VOICE_MAP: Record<string, string> = {
  nova: 'Leda',
  shimmer: 'Aoede',
  alloy: 'Kore',
  echo: 'Puck',
  fable: 'Charon',
  onyx: 'Charon',
};

const DEFAULT_VOICE = 'Leda';

/** Pull the sample rate out of an audio/L16 mime type such as "audio/L16;rate=24000". */
function parseSampleRate(mimeType: string | undefined): number {
  const match = mimeType?.match(/rate=(\d+)/i);
  return match ? parseInt(match[1], 10) : 24000;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const denied = await rejectSignedOut(req);
    if (denied) return denied;

    const { text, voice } = await req.json();

    if (!text) {
      throw new Error('Text is required');
    }

    // Limit text length to prevent potential issues
    // The model reads the text word for word, so drop markdown symbols
    const truncatedText = String(text).replace(/[*_#`]/g, '').substring(0, 1000);
    console.log("Processing text-to-speech request with text length:", truncatedText.length);

    const selectedVoice = VOICE_MAP[String(voice || '').toLowerCase()] || voice || DEFAULT_VOICE;
    console.log(`Using Gemini voice: ${selectedVoice}`);

    const result = await geminiGenerateContent(GEMINI_TTS_MODEL, {
      contents: [
        {
          role: 'user',
          parts: [{
            text: truncatedText,
            speechMetadata: { style: 'warm, friendly and natural' },
          }],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const part = result?.candidates?.[0]?.content?.parts?.find(
      (p: any) => p?.inlineData?.data || p?.inline_data?.data
    );
    const inline = part?.inlineData || part?.inline_data;

    if (!inline?.data) {
      console.error("No audio returned from Gemini:", JSON.stringify(result).slice(0, 800));
      throw new Error('No audio was generated');
    }

    // Gemini 3.8 voices return a finished WAV file. Older ones return bare samples that need a header.
    const isWav = inline.data.startsWith('UklGR'); // "RIFF" in base64
    const base64Audio = isWav
      ? inline.data
      : bytesToBase64(pcmToWav(
          base64ToBytes(inline.data),
          parseSampleRate(inline.mimeType || inline.mime_type),
          1,
        ));

    console.log("Speech generation successful, base64 length:", base64Audio.length);

    return new Response(
      JSON.stringify({ audioContent: base64Audio, mimeType: 'audio/wav' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (error) {
    console.error("Error in text-to-speech function:", error);
    return new Response(
      JSON.stringify({ error: describeGeminiError(error) }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
