import crypto from 'crypto';
import { cookies } from 'next/headers';

export const PASSCODE_COOKIE_NAME = 'sv_access_token';

function hashPasscode(code: string): string {
  return crypto.createHash('sha256').update(`stagevoice:${code}`).digest('hex');
}

export function isPasscodeRequired(): boolean {
  return Boolean(process.env.ACCESS_PASSCODE && process.env.ACCESS_PASSCODE.trim().length > 0);
}

export function verifyPasscodeValue(input: string): boolean {
  const expected = process.env.ACCESS_PASSCODE?.trim();
  if (!expected) return true;
  const a = Buffer.from(hashPasscode(input.trim()));
  const b = Buffer.from(hashPasscode(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getExpectedToken(): string {
  const expected = process.env.ACCESS_PASSCODE?.trim() || '';
  return hashPasscode(expected);
}

export async function isRequestAuthenticated(req?: Request): Promise<boolean> {
  if (!isPasscodeRequired()) return true;

  // Check HttpOnly cookie
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(PASSCODE_COOKIE_NAME)?.value;
  if (cookieToken) {
    const a = Buffer.from(cookieToken);
    const b = Buffer.from(getExpectedToken());
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  // Fallback header check
  const headerCode = req?.headers.get('x-access-passcode');
  if (headerCode && verifyPasscodeValue(headerCode)) {
    return true;
  }

  return false;
}
