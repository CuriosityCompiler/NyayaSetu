import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const ALLOWED_LANGS = new Set(['en', 'hi', 'kn', 'ta', 'te', 'mr']);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const text = (searchParams.get('text') || '').trim();
  const rawLang = (searchParams.get('lang') || 'en').toLowerCase().split('-')[0];

  if (!text || text.length > 300) {
    return NextResponse.json(
      { ok: false, message: 'Text of 1-300 characters is required.' },
      { status: 400 },
    );
  }

  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'en';
  const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
    lang,
  )}&q=${encodeURIComponent(text)}`;

  try {
    const upstream = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
      cache: 'no-store',
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { ok: false, message: 'Upstream TTS service unavailable.' },
        { status: 502 },
      );
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Failed to synthesize speech audio.' },
      { status: 502 },
    );
  }
}
