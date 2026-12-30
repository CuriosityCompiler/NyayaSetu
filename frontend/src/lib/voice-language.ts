import type { SupportedLocale } from './i18n';

export interface LanguageSwitchResult {
  targetLocale: SupportedLocale;
  remainingQuery: string | null;
}

const LANGUAGE_PATTERNS: Array<{
  locale: SupportedLocale;
  aliases: string[];
}> = [
  {
    locale: 'en',
    aliases: [
      'english',
      'अंग्रेजी',
      'अंग्रेज़ी',
      'इंग्लिश',
      'ಇಂಗ್ಲಿಷ್',
      'ஆங்கிலம்',
      'ఇంగ్లీష్',
      'इंग्रजी',
    ],
  },
  {
    locale: 'hi',
    aliases: ['hindi', 'हिन्दी', 'हिंदी', 'ಹಿಂದಿ', 'இந்தி', 'హిందీ'],
  },
  {
    locale: 'kn',
    aliases: ['kannada', 'कन्नड़', 'कन्नड', 'ಕನ್ನಡ', 'கன்னடம்', 'కన్నడ'],
  },
  {
    locale: 'ta',
    aliases: ['tamil', 'तमिल', 'तमिळ', 'ತಮಿಳು', 'தமிழ்', 'తమిళం'],
  },
  {
    locale: 'te',
    aliases: ['telugu', 'तेलुगु', 'तेलुगू', 'ತೆಲುಗು', 'தெலுங்கு', 'తెలుగు'],
  },
  {
    locale: 'mr',
    aliases: ['marathi', 'मराठी', 'ಮರಾಠಿ', 'மராத்தி', 'మరాఠీ'],
  },
];

const ENGLISH_INTENT_REGEX =
  /\b(?:speak|talk|reply|respond|answer|chat|switch|change|use|set|translate|explain|tell me|ask)\b(?:\s+\w+){0,3}\s+(?:to|in)\s+([a-z]+)/i;

const SHORT_DIRECT_REGEX =
  /^(?:in\s+)?([a-z]+)(?:\s+please|\s+language|\s+mode)?[.!?]?$/i;

const NATIVE_SWITCH_CUE_REGEX =
  /(?:में|ದಲ್ಲಿ|ல்|లో|मध्ये|बोल|बात|उत्तर|जवाब|भाषा|ಮಾತನಾಡ|ಹೇಳ|ಉತ್ತರ|ಭಾಷೆ|பேச|சொல்ல|பதில்|மொழி|మాట్లాడ|చెప్పు|సమాధానం|భాష|बोल|सांग|उत्तर|भाषा)/i;

function matchLocaleFromAlias(token: string): SupportedLocale | null {
  const normalized = token.trim().toLowerCase();
  for (const entry of LANGUAGE_PATTERNS) {
    if (entry.aliases.some((alias) => alias.toLowerCase() === normalized)) {
      return entry.locale;
    }
  }
  return null;
}

export function detectLanguageSwitchCommand(
  rawText: string,
): LanguageSwitchResult | null {
  const text = rawText.trim();
  if (!text) return null;

  // 1. Check explicit English intent phrases: "speak in Hindi", "switch to Kannada", etc.
  const englishMatch = text.match(ENGLISH_INTENT_REGEX);
  if (englishMatch) {
    const matchedLocale = matchLocaleFromAlias(englishMatch[1]);
    if (matchedLocale) {
      const stripped = text
        .replace(englishMatch[0], '')
        .replace(/^[\s,.:;-]+(?:and|then|please)?[\s,.:;-]*/i, '')
        .trim();
      return {
        targetLocale: matchedLocale,
        remainingQuery: stripped.length >= 4 ? stripped : null,
      };
    }
  }

  // 2. Check short direct commands like "Hindi please", "in Tamil", "Kannada"
  const shortMatch = text.match(SHORT_DIRECT_REGEX);
  if (shortMatch) {
    const matchedLocale = matchLocaleFromAlias(shortMatch[1]);
    if (matchedLocale) {
      return {
        targetLocale: matchedLocale,
        remainingQuery: null,
      };
    }
  }

  // 3. Check native-script commands when a language name + speaking/language cue appear
  if (NATIVE_SWITCH_CUE_REGEX.test(text)) {
    for (const entry of LANGUAGE_PATTERNS) {
      const foundAlias = entry.aliases.find((alias) =>
        text.toLowerCase().includes(alias.toLowerCase()),
      );
      if (foundAlias) {
        return {
          targetLocale: entry.locale,
          remainingQuery: text.length > 60 ? text : null,
        };
      }
    }
  }

  return null;
}
