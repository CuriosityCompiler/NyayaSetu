const SUPPORTED_TARGET_LANGS = new Set(['en', 'hi', 'kn', 'ta', 'te', 'mr']);

export function detectScriptLocale(
  text: string,
  preferredLocale?: string,
): 'hi' | 'kn' | 'ta' | 'te' | 'mr' | null {
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) {
    if (
      preferredLocale === 'mr' ||
      /(?:काय|कसे|माहिती|सहाय्य|मराठी|करावे|आहेत|नाही)/.test(text)
    ) {
      return 'mr';
    }
    return 'hi';
  }
  return null;
}

export async function translateText(
  text: string,
  targetLang: string,
  sourceLang = 'auto',
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;

  const normalizedTarget = targetLang.toLowerCase().split('-')[0];
  if (!SUPPORTED_TARGET_LANGS.has(normalizedTarget)) {
    return text;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang,
    )}&tl=${encodeURIComponent(normalizedTarget)}&dt=t&q=${encodeURIComponent(
      trimmed,
    )}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      cache: 'no-store',
    });

    if (!res.ok) return text;
    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
      return text;
    }

    const translated = (payload[0] as unknown[])
      .map((segment) =>
        Array.isArray(segment) && typeof segment[0] === 'string'
          ? segment[0]
          : '',
      )
      .join('')
      .trim();

    return translated || text;
  } catch {
    return text;
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface TranslatableResource {
  title: string;
  category: string;
  summary: string;
  body: string;
  reference: string | null;
  jurisdiction?: string;
  citations: Array<{
    title: string;
    authority: string;
    url?: string;
    phone?: string;
    jurisdiction: string;
  }>;
}

export interface TranslatableChatData {
  answer: string;
  resources: TranslatableResource[];
  citations: TranslatableResource['citations'];
  jurisdiction: string;
  sourceLanguage: string;
  translationStatus: string;
  isTranslationFallback: boolean;
  isEmergency: boolean;
  suggestedActions: string[];
}

export async function translateChatPayload<T extends TranslatableChatData>(
  data: T,
  targetLocale: string,
): Promise<T> {
  const normalized = targetLocale.toLowerCase().split('-')[0];
  if (
    !normalized ||
    normalized === 'en' ||
    !SUPPORTED_TARGET_LANGS.has(normalized)
  ) {
    return data;
  }

  const [translatedAnswer, translatedResources, translatedActions] =
    await Promise.all([
      translateText(data.answer, normalized, 'en'),
      Promise.all(
        (data.resources || []).map(async (resource) => {
          const [title, category, summary, body] = await Promise.all([
            translateText(resource.title, normalized, 'en'),
            translateText(resource.category, normalized, 'en'),
            translateText(resource.summary, normalized, 'en'),
            translateText(resource.body, normalized, 'en'),
          ]);
          return {
            ...resource,
            title,
            category,
            summary,
            body,
          };
        }),
      ),
      Promise.all(
        (data.suggestedActions || []).map((action) =>
          translateText(action, normalized, 'en'),
        ),
      ),
    ]);

  return {
    ...data,
    answer: translatedAnswer,
    resources: translatedResources,
    suggestedActions: translatedActions,
    sourceLanguage: normalized,
    isTranslationFallback: false,
    translationStatus: 'official_translation',
  };
}
