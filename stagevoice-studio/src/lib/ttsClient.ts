import type { ClientVoiceConfig, HostingStyle, ServerStatus } from '@/types/stagevoice';

const NOVELTY_VOICE_BLACKLIST =
  /Fred|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Ralph|Junior|Kathy|Bruce|Princess|Vicki/i;

export const US_MALE_NAMES =
  /Andrew|Brian|Guy|Christopher|Eric|Steffan|Roger|Davis|Tony|Evan|Nathan|Alex|Aaron|Tom|Reed|Eddy|Matthew|Mark|David|Ryan|Liam|Noah|Male/i;

const US_FEMALE_NAMES =
  /Samantha|Victoria|Aria|Jenny|Ava|Emma|Michelle|Ana|Zira|Allison|Susan|Siri.*Female|Google US English/i;

export function scoreAmericanVoice(v: SpeechSynthesisVoice): number {
  if (!v?.name) return -999;
  if (NOVELTY_VOICE_BLACKLIST.test(v.name)) return -500;
  const isUS = /en[-_]US/i.test(v.lang);
  const isEN = /^en/i.test(v.lang);
  if (!isEN) return -999;

  let score = isUS ? 100 : 20;
  if (/Natural|Online|Neural/i.test(v.name)) score += 90;
  if (/Premium|Enhanced|Siri/i.test(v.name)) score += 60;
  if (/Microsoft/i.test(v.name) && /Online|Natural/i.test(v.name)) score += 30;
  if (US_MALE_NAMES.test(v.name)) score += 50;
  if (US_FEMALE_NAMES.test(v.name)) score -= 25;
  if (/Compact|eSpeak|Festival/i.test(v.name)) score -= 80;
  return score;
}

export function getRankedEnglishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter((v) => /^en/i.test(v.lang) && !NOVELTY_VOICE_BLACKLIST.test(v.name))
    .sort((a, b) => scoreAmericanVoice(b) - scoreAmericanVoice(a));
}

export function resolveActiveTtsEngine(
  config: ClientVoiceConfig,
  serverStatus: ServerStatus
): 'elevenlabs' | 'openai' | 'browser' {
  const hasEleven = serverStatus.hasElevenLabs || Boolean(config.localElevenKey?.trim());
  const hasOpenAI = serverStatus.hasOpenAI || Boolean(config.localOpenaiKey?.trim());

  if (config.ttsEngine === 'elevenlabs' && hasEleven) return 'elevenlabs';
  if (config.ttsEngine === 'openai' && hasOpenAI) return 'openai';
  if (config.ttsEngine === 'browser') return 'browser';
  if (hasEleven) return 'elevenlabs';
  if (hasOpenAI) return 'openai';
  return 'browser';
}

const audioBlobCache = new Map<string, string>();

export async function fetchCloudTtsUrl(params: {
  text: string;
  annotated?: string;
  style: HostingStyle;
  useStagePauses: boolean;
  config: ClientVoiceConfig;
  engine: 'elevenlabs' | 'openai';
}): Promise<string> {
  const { text, annotated, style, useStagePauses, config, engine } = params;
  const voiceKey = engine === 'elevenlabs' ? config.elevenVoice : config.openaiVoice;
  const cacheKey = `${engine}:${style}:${voiceKey}:${useStagePauses ? 'p1' : 'p0'}:${annotated || text}`;
  const cached = audioBlobCache.get(cacheKey);
  if (cached) return cached;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.localOpenaiKey?.trim()) headers['x-openai-key'] = config.localOpenaiKey.trim();
  if (config.localElevenKey?.trim()) headers['x-eleven-key'] = config.localElevenKey.trim();

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      text,
      annotated,
      style,
      useStagePauses,
      engine,
      openaiVoice: config.openaiVoice,
      elevenVoice: config.elevenVoice,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `TTS HTTP ${res.status}`);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  audioBlobCache.set(cacheKey, url);
  return url;
}
