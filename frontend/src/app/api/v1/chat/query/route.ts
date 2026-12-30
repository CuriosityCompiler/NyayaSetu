import { NextResponse } from 'next/server';
import { getStaticChatResponse } from '@/lib/static-chat';
import {
  detectScriptLocale,
  translateChatPayload,
  translateText,
} from '@/lib/translate-chat';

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

  const requestedLocale =
    'locale' in body && typeof body.locale === 'string'
      ? body.locale.toLowerCase().split('-')[0]
      : 'en';
  const trimmedMessage = body.message.trim();
  const scriptLocale = detectScriptLocale(trimmedMessage, requestedLocale);
  const effectiveLocale = scriptLocale || requestedLocale || 'en';

  const matchQuery =
    effectiveLocale !== 'en'
      ? await translateText(trimmedMessage, 'en', effectiveLocale)
      : trimmedMessage;

  const baseData = getStaticChatResponse(matchQuery, effectiveLocale);
  const localizedData = await translateChatPayload(baseData, effectiveLocale);

  return NextResponse.json({ ok: true, data: localizedData });
}
