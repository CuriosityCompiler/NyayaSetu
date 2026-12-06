import { NextResponse } from 'next/server';
import { getStaticChatResponse } from '@/lib/static-chat';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Request body must be valid JSON.' },
      { status: 400 },
    );
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('message' in body) ||
    typeof body.message !== 'string' ||
    body.message.trim().length === 0 ||
    body.message.length > 1000 ||
    ('locale' in body &&
      body.locale !== undefined &&
      (typeof body.locale !== 'string' || body.locale.length > 10))
  ) {
    return NextResponse.json(
      { ok: false, message: 'A message of 1–1000 characters is required.' },
      { status: 400 },
    );
  }

  const locale =
    'locale' in body && typeof body.locale === 'string'
      ? body.locale.toLowerCase()
      : 'en';
  const data = getStaticChatResponse(body.message.trim(), locale);

  return NextResponse.json({ ok: true, data });
}
