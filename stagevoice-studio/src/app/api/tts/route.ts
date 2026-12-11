import { NextResponse } from 'next/server';
import { isRequestAuthenticated } from '@/lib/auth';
import type { HostingStyle } from '@/types/stagevoice';

const HOST_INSTRUCTIONS: Record<HostingStyle, string> = {
  summit:
    'Speak as a polished, confident, warm American male keynote MC at a Silicon Valley tech summit. Crisp articulation, poised rhythm, subtle warmth, and natural brief pauses on key phrases.',
  gala:
    'Speak as a charismatic, resonant, energetic American male awards gala host on stage. Rich vocal warmth, celebratory enthusiasm, theatrical pacing, and clear dramatic emphasis before big reveals.',
  casual:
    'Speak as a witty, relaxed, engaging American male event host talking naturally to a live crowd. Conversational cadence, genuine smile in the voice, effortless phrasing.',
};

export async function POST(req: Request) {
  if (!(await isRequestAuthenticated(req))) {
    return NextResponse.json({ error: '需要输入访问密码才能调用语音服务' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const annotated = typeof body.annotated === 'string' ? body.annotated.trim() : '';
  const useStagePauses = body.useStagePauses !== false;
  const style: HostingStyle = ['summit', 'gala', 'casual'].includes(body.style)
    ? body.style
    : 'summit';
  const enginePref = typeof body.engine === 'string' ? body.engine : 'auto';
  const openaiVoice = typeof body.openaiVoice === 'string' ? body.openaiVoice : 'ash';
  const elevenVoice =
    typeof body.elevenVoice === 'string' && body.elevenVoice.trim()
      ? body.elevenVoice.trim()
      : 'pNInz6obpgDQGcFmaJgB';

  if (!text) {
    return NextResponse.json({ error: '缺少朗读文本' }, { status: 400 });
  }

  const openaiKey =
    process.env.OPENAI_API_KEY?.trim() || req.headers.get('x-openai-key')?.trim() || '';
  const elevenKey =
    process.env.ELEVENLABS_API_KEY?.trim() || req.headers.get('x-eleven-key')?.trim() || '';

  const spokenInput =
    useStagePauses && annotated
      ? annotated
          .replace(/\*/g, '')
          .replace(/\/\//g, ' ... ')
          .replace(/\//g, '')
          .replace(/\s+/g, ' ')
          .trim()
      : text;

  const chosenEngine =
    enginePref === 'elevenlabs' && elevenKey
      ? 'elevenlabs'
      : enginePref === 'openai' && openaiKey
        ? 'openai'
        : elevenKey
          ? 'elevenlabs'
          : openaiKey
            ? 'openai'
            : null;

  if (!chosenEngine) {
    return NextResponse.json({ error: '未配置云端语音 API Key' }, { status: 400 });
  }

  try {
    if (chosenEngine === 'elevenlabs') {
      const voicePreset =
        style === 'gala'
          ? { stability: 0.38, similarity_boost: 0.82, style: 0.62, use_speaker_boost: true }
          : style === 'casual'
            ? { stability: 0.42, similarity_boost: 0.8, style: 0.5, use_speaker_boost: true }
            : { stability: 0.52, similarity_boost: 0.8, style: 0.38, use_speaker_boost: true };

      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${elevenVoice}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elevenKey,
        },
        body: JSON.stringify({
          text: spokenInput,
          model_id: 'eleven_multilingual_v2',
          voice_settings: voicePreset,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return NextResponse.json(
          { error: `ElevenLabs HTTP ${res.status}: ${errText.slice(0, 140)}` },
          { status: res.status }
        );
      }

      const audioBuffer = await res.arrayBuffer();
      return new NextResponse(audioBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'private, max-age=3600',
        },
      });
    }

    // OpenAI TTS: prefer gpt-4o-mini-tts with style-specific MC instructions
    let res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice: openaiVoice,
        input: spokenInput,
        instructions: HOST_INSTRUCTIONS[style],
      }),
    });

    if (!res.ok) {
      // Fallback to tts-1-hd for older accounts
      res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'tts-1-hd',
          voice: ['onyx', 'echo', 'ash'].includes(openaiVoice) ? openaiVoice : 'onyx',
          input: text,
        }),
      });
    }

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: errJson?.error?.message || `OpenAI TTS HTTP ${res.status}` },
        { status: res.status }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '语音合成失败';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
