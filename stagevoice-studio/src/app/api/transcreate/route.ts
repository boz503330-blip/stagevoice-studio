import { NextResponse } from 'next/server';
import { isRequestAuthenticated } from '@/lib/auth';
import type { HostingStyle } from '@/types/stagevoice';

const STYLE_PROMPTS: Record<HostingStyle, string> = {
  summit:
    'Business & Tech Summit MC: poised, authoritative, crisp Silicon Valley / TED keynote rhythm, warm yet sharp.',
  gala:
    'Annual Awards Gala MC: charismatic, grand, celebratory, high stage warmth, engaging crowd energy and dramatic build-up.',
  casual:
    'Casual Party / Fireside MC: witty, relaxed, conversational American idioms, genuine warmth, zero stiffness.',
};

function extractJsonObject(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function POST(req: Request) {
  if (!(await isRequestAuthenticated(req))) {
    return NextResponse.json({ error: '需要输入访问密码才能调用 AI 服务' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const zhText = typeof body.zhText === 'string' ? body.zhText.trim() : '';
  const style: HostingStyle = ['summit', 'gala', 'casual'].includes(body.style)
    ? body.style
    : 'summit';
  const providerPref = typeof body.provider === 'string' ? body.provider : 'auto';
  const openaiModel = body.model === 'gpt-4o' ? 'gpt-4o' : 'gpt-4o-mini';
  const doubaoModel =
    (typeof body.doubaoModel === 'string' && body.doubaoModel.trim()) ||
    process.env.ARK_MODEL?.trim() ||
    process.env.DOUBAO_MODEL?.trim() ||
    'doubao-1-5-pro-32k-250115';

  if (!zhText) {
    return NextResponse.json({ error: '请输入需要改写的中文主持词' }, { status: 400 });
  }

  const doubaoKey =
    process.env.ARK_API_KEY?.trim() ||
    process.env.DOUBAO_API_KEY?.trim() ||
    req.headers.get('x-doubao-key')?.trim() ||
    '';
  const openaiKey =
    process.env.OPENAI_API_KEY?.trim() || req.headers.get('x-openai-key')?.trim() || '';

  const useDoubao =
    providerPref === 'doubao'
      ? Boolean(doubaoKey)
      : providerPref === 'openai'
        ? false
        : Boolean(doubaoKey);

  const apiKey = useDoubao ? doubaoKey : openaiKey;
  if (!apiKey) {
    return NextResponse.json(
      { error: '未配置豆包（ARK_API_KEY）或 OpenAI API Key，请在「设置」或 Vercel 环境变量中配置' },
      { status: 400 }
    );
  }

  const baseUrl = useDoubao
    ? (process.env.ARK_BASE_URL?.trim() || 'https://ark.cn-beijing.volces.com/api/v3').replace(
        /\/$/,
        ''
      )
    : (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
  const targetModel = useDoubao ? doubaoModel : openaiModel;

  const systemPrompt = `You are a top American event MC and bilingual script transcreator helping a Chinese host transition to American English hosting.
Transcreate the user's Chinese hosting script into idiomatic, natural American English MC lines (NOT literal word-for-word translation).
Split the script into natural speakable stage sentences/beats (usually 2-6 sentences depending on input length).
Target hosting style: ${STYLE_PROMPTS[style]}

Return ONLY valid JSON (no markdown fences, no extra text) with this exact schema:
{
  "sentences": [
    {
      "zh": "corresponding Chinese sentence segment",
      "en": "clean American English MC sentence",
      "annotated": "same English sentence with *stress* asterisks on 2-4 key stressed words, / for short breath pauses, and // for longer dramatic or applause pauses",
      "cue": "short Chinese stage direction cue (6-16 chars), e.g. 眼神扫视全场 · 语调上扬",
      "tip": "brief Chinese hosting tip explaining why this American phrasing works better on stage"
    }
  ]
}`;

  try {
    const payload: Record<string, unknown> = {
      model: targetModel,
      temperature: 0.72,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: zhText },
      ],
    };
    if (!useDoubao) {
      payload.response_format = { type: 'json_object' };
    }

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!upstream.ok) {
      const errJson = await upstream.json().catch(() => ({}));
      const msg = errJson?.error?.message || `AI API HTTP ${upstream.status}`;
      return NextResponse.json({ error: msg }, { status: upstream.status });
    }

    const data = await upstream.json();
    const content = data.choices?.[0]?.message?.content || '';
    const parsed = extractJsonObject(content);
    if (!Array.isArray(parsed.sentences) || parsed.sentences.length === 0) {
      return NextResponse.json({ error: '模型返回格式异常，请重试' }, { status: 502 });
    }

    return NextResponse.json({ sentences: parsed.sentences, provider: useDoubao ? 'doubao' : 'openai' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '改写请求失败';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
