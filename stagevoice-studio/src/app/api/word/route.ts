import { NextResponse } from 'next/server';
import { isRequestAuthenticated } from '@/lib/auth';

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
    return NextResponse.json({ error: '需要输入访问密码' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const word = typeof body.word === 'string' ? body.word.trim() : '';
  const sentence = typeof body.sentence === 'string' ? body.sentence.trim() : '';
  const providerPref = typeof body.provider === 'string' ? body.provider : 'auto';
  const doubaoModel =
    (typeof body.doubaoModel === 'string' && body.doubaoModel.trim()) ||
    process.env.ARK_MODEL?.trim() ||
    process.env.DOUBAO_MODEL?.trim() ||
    'doubao-1-5-pro-32k-250115';

  if (!word) {
    return NextResponse.json({ error: '缺少单词参数' }, { status: 400 });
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
    return NextResponse.json({ error: '未配置豆包或 OpenAI API Key' }, { status: 400 });
  }

  const baseUrl = useDoubao
    ? (process.env.ARK_BASE_URL?.trim() || 'https://ark.cn-beijing.volces.com/api/v3').replace(
        /\/$/,
        ''
      )
    : (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');

  try {
    const payload: Record<string, unknown> = {
      model: useDoubao ? doubaoModel : 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            'You are an American English pronunciation and stage MC coaching expert. Given an English word and its hosting sentence context, return ONLY valid JSON (no markdown fences): {"ipa": "/.../", "pos": "n./v./adj.", "zh": "concise Chinese meaning in this hosting context", "stageTip": "Chinese tip on American pronunciation (stress, flap T, linking) and stage delivery", "collocations": ["idiomatic MC phrase 1", "idiomatic MC phrase 2"]}',
        },
        {
          role: 'user',
          content: `Word: "${word}"\nHosting sentence: "${sentence}"`,
        },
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
      return NextResponse.json(
        { error: errJson?.error?.message || `AI API HTTP ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const data = await upstream.json();
    const info = extractJsonObject(data.choices?.[0]?.message?.content || '{}');
    return NextResponse.json({
      word,
      ipa: info.ipa || '',
      pos: info.pos || 'word',
      zh: info.zh || '',
      stageTip: info.stageTip || '',
      collocations: Array.isArray(info.collocations) ? info.collocations : [],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '单词解析失败';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
