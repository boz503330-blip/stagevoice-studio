import { NextResponse } from 'next/server';
import {
  PASSCODE_COOKIE_NAME,
  getExpectedToken,
  isPasscodeRequired,
  verifyPasscodeValue,
} from '@/lib/auth';

export async function POST(req: Request) {
  if (!isPasscodeRequired()) {
    return NextResponse.json({ ok: true, authenticated: true });
  }

  const body = await req.json().catch(() => ({}));
  const passcode = typeof body.passcode === 'string' ? body.passcode : '';

  if (!verifyPasscodeValue(passcode)) {
    return NextResponse.json({ ok: false, error: '访问密码不正确，请重试' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, authenticated: true });
  res.cookies.set(PASSCODE_COOKIE_NAME, getExpectedToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(PASSCODE_COOKIE_NAME);
  return res;
}
