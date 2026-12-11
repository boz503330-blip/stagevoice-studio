import { NextResponse } from 'next/server';
import { isRequestAuthenticated } from '@/lib/auth';

export async function POST(req: Request) {
  if (!(await isRequestAuthenticated(req))) {
    return NextResponse.json({ error: '需要输入访问密码' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const word = typeof body.word === 'string' ? body.word.trim() : '';
  const sentence = typeof body.sentence === 'string' ? body.sentence.trim() : '';

  if (!word) {
    return NextResponse.json({ error: '缺少单词参数' }, { status: 400 });
  }

  const apiKey =
    process.env.OPENAI_API_KEY?.trim() || req.headers.get('x-openai-key')?.trim() || '';

  if (!apiKey) {
    return NextResponse.json({ error: '未配置 OPENAI_API_KEY' }, { status: 400 });
  }

  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'You are an American English pronunciation and stage MC coaching expert. Given an English word and its hosting sentence context, return ONLY valid JSON: {"ipa": "/.../", "pos": "n./v./adj.", "zh": "concise Chinese meaning in this hosting context", "stageTip": "Chinese tip on American pronunciation (stress, flap T, linking) and stage delivery", "collocations": ["idiomatic MC phrase 1", "idiomatic MC phrase 2"]}',
          },
          {
            role: 'user',
            content: `Word: "${word}"\nHosting sentence: "${sentence}"`,
          },
        ],
      }),
    });

    if (!upstream.ok) {
      const errJson = await upstream.json().catch(() => ({}));
      return NextResponse.json(
        { error: errJson?.error?.message || `OpenAI HTTP ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const data = await upstream.json();
    const info = JSON.parse(data.choices?.[0]?.message?.content || '{}');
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
