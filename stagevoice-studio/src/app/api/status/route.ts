import { NextResponse, connection } from 'next/server';
import { isPasscodeRequired, isRequestAuthenticated } from '@/lib/auth';

export async function GET(req: Request) {
  await connection();
  const requiresPasscode = isPasscodeRequired();
  const authenticated = await isRequestAuthenticated(req);

  return NextResponse.json({
    hasDoubao: Boolean(process.env.ARK_API_KEY?.trim() || process.env.DOUBAO_API_KEY?.trim()),
    defaultDoubaoModel:
      process.env.ARK_MODEL?.trim() ||
      process.env.DOUBAO_MODEL?.trim() ||
      'doubao-1-5-pro-32k-250115',
    hasOpenAI: Boolean(process.env.OPENAI_API_KEY?.trim()),
    hasElevenLabs: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
    requiresPasscode,
    authenticated,
  });
}
