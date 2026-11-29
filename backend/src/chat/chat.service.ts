import { Injectable } from '@nestjs/common';
import {
  ApprovalState,
  ContentLocale,
  ReviewState,
  TopicStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { isTrustedOfficialUrl } from '../common/utils/official-url';
import { ChatFeedbackDto, ChatQueryDto } from './dto/chat-query.dto';
type SupportedChatLocale = 'en' | 'hi' | 'kn' | 'ta' | 'te' | 'mr';

const SUPPORTED_LOCALES: readonly SupportedChatLocale[] = [
  'en',
  'hi',
  'kn',
  'ta',
  'te',
  'mr',
];

const HELPLINE_SENTENCES: Record<SupportedChatLocale, string> = {
  en: 'If your matter is urgent, please call the National Legal Aid Helpline directly at 15100 (toll-free 24x7).',
  hi: 'यदि आपका मामला अत्यावश्यक है, तो कृपया राष्ट्रीय कानूनी सहायता हेल्पलाइन 15100 पर सीधे कॉल करें (टोल-फ्री 24x7)।',
  kn: 'ನಿಮ್ಮ ವಿಷಯ ತುರ್ತಾಗಿದ್ದರೆ, ದಯವಿಟ್ಟು ರಾಷ್ಟ್ರೀಯ ಕಾನೂನು ನೆರವು ಸಹಾಯವಾಣಿ 15100ಕ್ಕೆ ನೇರವಾಗಿ ಕರೆಮಾಡಿ (ಟೋಲ್-ಫ್ರೀ 24x7).',
  ta: 'உங்கள் பிரச்சினை அவசரமானது என்றால், தேசிய சட்ட உதவி அழைப்பு எண் 15100-ஐ நேரடியாக அழைக்கவும் (கட்டணமில்லா 24x7).',
  te: 'మీ విషయం అత్యవసరమైతే, జాతీయ న్యాయ సహాయ హెల్ప్‌లైన్ 15100కు నేరుగా కాల్ చేయండి (టోల్-ఫ్రీ 24x7).',
  mr: 'तुमची बाब तातडीची असल्यास, कृपया राष्ट्रीय विधी सहाय्य हेल्पलाइन 15100 वर थेट कॉल करा (टोल-फ्री 24x7).',
};

const EMERGENCY_NOTICES: Record<SupportedChatLocale, string> = {
  en: 'If you are in immediate danger, call 112 now. Women\'s Helpline: 181. Childline: 1098.',
  hi: 'यदि आप तत्काल खतरे में हैं, तो अभी 112 पर कॉल करें। महिला हेल्पलाइन: 181। चाइल्डलाइन: 1098।',
  kn: 'ನೀವು ತಕ್ಷಣದ ಅಪಾಯದಲ್ಲಿದ್ದರೆ, ಈಗಲೇ 112ಕ್ಕೆ ಕರೆಮಾಡಿ. ಮಹಿಳಾ ಸಹಾಯವಾಣಿ: 181. ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ: 1098.',
  ta: 'உடனடி ஆபத்தில் இருந்தால், இப்போது 112-ஐ அழைக்கவும். பெண்கள் உதவி எண்: 181. குழந்தைகள் உதவி எண்: 1098.',
  te: 'మీరు తక్షణ ప్రమాదంలో ఉంటే, వెంటనే 112కు కాల్ చేయండి. మహిళా హెల్ప్‌లైన్: 181. చైల్డ్‌లైన్: 1098.',
  mr: 'तुम्ही तात्काळ धोक्यात असल्यास, आत्ताच 112 वर कॉल करा. महिला हेल्पलाइन: 181. चाइल्डलाइन: 1098.',
};

export interface Citation {
  title: string;
  authority: string;
  url?: string;
  phone?: string;
  address?: string;
  jurisdiction: string;
  lastVerified?: string;
}

export interface ChatResource {
  title: string;
  category: string;
  summary: string;
  body: string;
  reference: string | null;
  jurisdiction: string;
  citations: Citation[];
}

export interface ChatQueryResponse {
  answer: string;
  resources: ChatResource[];
  citations: Citation[];
  jurisdiction: string;
  lastVerified?: string;
  sourceLanguage: string;
  translationStatus:
    | 'human_reviewed'
    | 'official_translation'
    | 'translation_unavailable';
  isTranslationFallback: boolean;
  isEmergency: boolean;
  suggestedActions: string[];
}

interface MatchedContent {
  topic: {
    slug: string;
    category: string;
  };
  content: {
    id: string;
    jurisdiction: string;
    sourceReference: string | null;
    updatedAt: Date;
    translations: Array<{
      locale: ContentLocale;
      title: string;
      summary: string;
      body: string;
      reviewState: ReviewState;
      reviewedById: string | null;
      officialSourceUrl: string | null;
      reviewedBy: { role: string } | null;
    }>;
  };
  answerTranslation: MatchedContent['content']['translations'][number];
  score: number;
}

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async handleQuery(
    dto: ChatQueryDto,
    _userId?: string,
  ): Promise<ChatQueryResponse> {
    const localeValue = dto.locale || ContentLocale.en;
    const locale = isSupportedLocale(localeValue) ? localeValue : undefined;
    const message = dto.message.trim();
    const isEmergency = isEmergencyQuestion(message);

    const aidQuery = isLegalAidQuestion(message);
    const aidSearchTerms = aidQuery
      ? [
          ...new Set([
            'legal',
            ...tokenize(message).filter((term) => term.length >= 3),
          ]),
        ].slice(0, 8)
      : [];
    const [topics, officialSources, legalAidContacts] = await Promise.all([
      this.prisma.legalTopic.findMany({
        where: { status: TopicStatus.PUBLISHED },
        include: {
          contents: {
            where: { approvalState: ApprovalState.APPROVED },
            orderBy: { version: 'desc' },
            take: 1,
            include: {
              translations: {
                where: { reviewState: ReviewState.APPROVED },
                include: {
                  reviewedBy: { select: { role: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.officialSource.findMany({
        where: { lastVerified: { not: null } },
        orderBy: { lastVerified: 'desc' },
        select: {
          authority: true,
          url: true,
          lastVerified: true,
        },
      }),
      aidQuery
        ? this.prisma.legalAidContact.findMany({
            where: {
              verificationStatus: VerificationStatus.VERIFIED,
              ...(dto.state
                ? { state: { equals: dto.state, mode: 'insensitive' as const } }
                : {}),
              ...(dto.district
                ? {
                    district: {
                      equals: dto.district,
                      mode: 'insensitive' as const,
                    },
                  }
                : {}),
              ...(aidSearchTerms.length
                ? {
                    OR: aidSearchTerms.flatMap((term) => [
                      {
                        authority: {
                          contains: term,
                          mode: 'insensitive' as const,
                        },
                      },
                      {
                        state: {
                          contains: term,
                          mode: 'insensitive' as const,
                        },
                      },
                      {
                        district: {
                          contains: term,
                          mode: 'insensitive' as const,
                        },
                      },
                      {
                        address: {
                          contains: term,
                          mode: 'insensitive' as const,
                        },
                      },
                    ]),
                  }
                : {}),
            },
            orderBy: { lastVerified: 'desc' },
            take: 5,
            select: {
              authority: true,
              state: true,
              district: true,
              email: true,
              hours: true,
              phone: true,
              address: true,
              sourceUrl: true,
              lastVerified: true,
            },
          })
        : Promise.resolve([]),
    ]);
    const legalAidResources: ChatResource[] = legalAidContacts.map(
      (contact) => {
        const citation: Citation = {
          title: contact.authority,
          authority: `${contact.state}${contact.district ? ` - ${contact.district}` : ''}`,
          ...(contact.sourceUrl && isTrustedOfficialUrl(contact.sourceUrl)
            ? { url: contact.sourceUrl }
            : {}),
          phone: contact.phone,
          address: contact.address,
          jurisdiction: 'IN',
          ...(contact.lastVerified
            ? { lastVerified: contact.lastVerified.toISOString() }
            : {}),
        };
        const details = [
          `Address: ${contact.address}`,
          `Phone: ${contact.phone}`,
          contact.email ? `Email: ${contact.email}` : undefined,
          contact.hours ? `Office hours: ${contact.hours}` : undefined,
        ].filter((detail): detail is string => Boolean(detail));

        return {
          title: contact.authority,
          category: 'Legal Aid Directory',
          summary: `${contact.state}${contact.district ? ` · ${contact.district}` : ''}`,
          body: details.join('\n'),
          reference: citation.url || null,
          jurisdiction: 'IN',
          citations: [citation],
        };
      },
    );
    const legalAidCitations = legalAidResources.flatMap(
      (resource) => resource.citations,
    );

    const baseMatches = topics.flatMap((topic) => {
      const content = topic.contents[0];
      if (!content) {
        return [];
      }

      const english = content.translations.find(
        (translation) => translation.locale === ContentLocale.en,
      );
      const localized = locale
        ? content.translations.find(
            (translation) => translation.locale === locale,
          )
        : undefined;
      const answerTranslation = localized || english;

      if (!answerTranslation) {
        return [];
      }

      return [
        {
          topic,
          content,
          answerTranslation,
        },
      ];
    });

    const rankMatches = (query: string): MatchedContent[] => {
      const searchTerms = tokenize(query);
      return baseMatches
        .map((candidate) => {
          const searchableText = [
            candidate.topic.slug.replace(/-/g, ' '),
            candidate.topic.category,
            ...candidate.content.translations.flatMap((translation) => [
              translation.title,
              translation.summary,
              translation.body,
            ]),
          ].join(' ');
          const searchableTerms = new Set(tokenize(searchableText));
          const score = searchTerms.reduce((total, term) => {
            if (searchableTerms.has(term)) {
              return total + 1;
            }
            if (
              term.length >= 5 &&
              [...searchableTerms].some((candidateTerm) =>
                candidateTerm.startsWith(term.slice(0, -1)),
              )
            ) {
              return total + 0.5;
            }
            return total;
          }, 0);
          return {
            ...candidate,
            score,
          };
        })
        .filter((candidate) => candidate.score > 0)
        .sort((left, right) => right.score - left.score)
        .slice(0, 3);
    };

    const ranked = rankMatches(message);

    const match = ranked[0];
    if (!match) {
      if (legalAidResources.length > 0) {
        const effectiveLocale = locale || 'en';
        const responseCitations = withEmergencyCitation(
          legalAidCitations,
          isEmergency,
        );
        const answer = appendLocalizedHelpline(
          `Found ${legalAidResources.length} verified legal aid contact${legalAidResources.length === 1 ? '' : 's'} matching "${message}".`,
          effectiveLocale,
        );

        return {
          answer: appendEmergencyNotice(answer, effectiveLocale, isEmergency),
          resources: legalAidResources,
          citations: responseCitations,
          jurisdiction: 'IN',
          lastVerified: latestVerifiedDate(responseCitations),
          sourceLanguage: 'en',
          translationStatus:
            effectiveLocale === 'en'
              ? 'human_reviewed'
              : 'translation_unavailable',
          isTranslationFallback: effectiveLocale !== 'en',
          isEmergency,
          suggestedActions: [],
        };
      }

      const availableTopics = baseMatches
        .slice(0, 4)
        .map((candidate) => candidate.answerTranslation.title);
      return this.unmatchedResponse(
        locale,
        localeValue,
        officialSources,
        isEmergency,
        legalAidCitations,
        availableTopics,
      );
    }

    const resources: ChatResource[] = [
      ...ranked.map((candidate) => ({
        title: candidate.answerTranslation.title,
        category: candidate.topic.category,
        summary: candidate.answerTranslation.summary,
        body: candidate.answerTranslation.body,
        reference: candidate.content.sourceReference,
        jurisdiction: candidate.content.jurisdiction || 'IN',
        citations: this.buildCitations(candidate, officialSources),
      })),
      ...legalAidResources,
    ];
    const citations = resources.flatMap((resource) => resource.citations);
    const jurisdiction = match.content.jurisdiction || 'IN';
    const lastVerified = latestVerifiedDate(citations);
    const hasReviewedLocale =
      locale !== undefined &&
      ranked.every(
        (candidate) =>
          candidate.answerTranslation.locale === locale &&
          candidate.answerTranslation.reviewState === ReviewState.APPROVED &&
          Boolean(candidate.answerTranslation.reviewedById) &&
          ['REVIEWER', 'ADMIN'].includes(
            candidate.answerTranslation.reviewedBy?.role || '',
          ),
      );
    const hasOfficialLocale =
      hasReviewedLocale &&
      ranked.every(
        (candidate) =>
          candidate.answerTranslation.officialSourceUrl !== null &&
          isTrustedOfficialUrl(candidate.answerTranslation.officialSourceUrl),
      );
    const effectiveLocale = locale || 'en';
    const answer = appendLocalizedHelpline(
      `Found ${resources.length} approved resource${resources.length === 1 ? '' : 's'} matching "${message}".`,
      effectiveLocale,
    );

    return {
      answer: appendEmergencyNotice(answer, effectiveLocale, isEmergency),
      resources,
      citations: withEmergencyCitation(citations, isEmergency),
      jurisdiction,
      lastVerified,
      sourceLanguage: match.answerTranslation.locale,
      translationStatus: hasOfficialLocale
        ? 'official_translation'
        : hasReviewedLocale
          ? 'human_reviewed'
          : 'translation_unavailable',
      isTranslationFallback: !hasReviewedLocale,
      isEmergency,
      suggestedActions: [],
    };
  }

  async saveFeedback(dto: ChatFeedbackDto) {
    return this.prisma.chatFeedback.create({
      data: {
        sessionId: dto.sessionId,
        rating: dto.rating,
        feedbackText: dto.feedbackText,
      },
    });
  }

  private buildCitations(
    match: MatchedContent,
    officialSources: Array<{
      authority: string;
      url: string;
      lastVerified: Date | null;
    }>,
  ): Citation[] {
    const reference = (match.content.sourceReference || '').toLowerCase();
    const trustedSources = officialSources.filter((source) =>
      isTrustedOfficialUrl(source.url),
    );
    const matches = trustedSources.filter((source) => {
      const host = safeHost(source.url);
      const authorityTokens = source.authority
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length > 3);
      return (
        reference.includes(host) ||
        authorityTokens.some((token) => reference.includes(token))
      );
    });

    const citations: Citation[] = matches.map((source) => ({
      title: match.answerTranslation.title,
      authority: source.authority,
      url: source.url,
      jurisdiction: match.content.jurisdiction || 'IN',
      ...(source.lastVerified
        ? { lastVerified: source.lastVerified.toISOString() }
        : {}),
    }));

    const translationUrl = match.answerTranslation.officialSourceUrl;
    if (translationUrl && isTrustedOfficialUrl(translationUrl)) {
        const source = trustedSources.find(
          (candidate) => safeHost(candidate.url) === safeHost(translationUrl),
        );
        citations.unshift({
          title: match.answerTranslation.title,
          authority: source?.authority || new URL(translationUrl).hostname,
          url: translationUrl,
          jurisdiction: match.content.jurisdiction || 'IN',
          ...(source?.lastVerified
            ? { lastVerified: source.lastVerified.toISOString() }
            : {}),
        });
    }

    const referenceUrl = extractTrustedReferenceUrl(reference);
    if (
      referenceUrl &&
      !citations.some((citation) => citation.url === referenceUrl)
    ) {
      citations.push({
        title: match.answerTranslation.title,
        authority: new URL(referenceUrl).hostname,
        url: referenceUrl,
        jurisdiction: match.content.jurisdiction || 'IN',
      });
    }

    const nalsa = trustedSources.find((source) =>
      source.authority.toLowerCase().includes('nalsa'),
    );
    if (
      nalsa &&
      !citations.some(
        (citation) =>
          citation.url && safeHost(citation.url) === safeHost(nalsa.url),
      )
    ) {
      citations.push({
        title: 'National Legal Aid Helpline',
        authority: nalsa.authority,
        url: nalsa.url,
        phone: '15100',
        jurisdiction: match.content.jurisdiction || 'IN',
        ...(nalsa.lastVerified
          ? { lastVerified: nalsa.lastVerified.toISOString() }
          : {}),
      });
    }

    return citations;
  }

  private unmatchedResponse(
    locale: SupportedChatLocale | undefined,
    requestedLocale: string,
    officialSources: Array<{
      authority: string;
      url: string;
      lastVerified: Date | null;
    }>,
    isEmergency: boolean,
    legalAidCitations: Citation[],
    availableTopics: string[] = [],
  ): ChatQueryResponse {
    const nalsa = officialSources.find(
      (source) =>
        source.authority.toLowerCase().includes('nalsa') &&
        isTrustedOfficialUrl(source.url),
    );
    const citations: Citation[] = nalsa
      ? [
          {
            title: 'National Legal Aid Helpline',
            authority: nalsa.authority,
            url: nalsa.url,
            phone: '15100',
            jurisdiction: 'IN',
            ...(nalsa.lastVerified
              ? { lastVerified: nalsa.lastVerified.toISOString() }
              : {}),
          },
        ]
      : [];
    const responseCitations = withEmergencyCitation(
      [...citations, ...legalAidCitations],
      isEmergency,
    );

    const effectiveLocale =
      requestedLocale !== locale ? 'en' : locale || 'en';
    const topicHint = availableTopics.length
      ? `\n\nYou can ask about: ${availableTopics.join(', ')}.`
      : '';
    const answer = `${UNMATCHED_NOTICES[effectiveLocale]}${
      effectiveLocale === 'en' ? topicHint : ''
    }`;

    return {
      answer: appendEmergencyNotice(answer, effectiveLocale, isEmergency),
      resources: [],
      citations: responseCitations,
      jurisdiction: 'IN',
      lastVerified: latestVerifiedDate(responseCitations),
      sourceLanguage: 'en',
      translationStatus: 'translation_unavailable',
      isTranslationFallback: effectiveLocale !== 'en',
      isEmergency,
      suggestedActions: availableTopics,
    };
  }
}

const UNMATCHED_NOTICES: Record<SupportedChatLocale, string> = {
  en: `I could not find an exact verified guide matching your question. Try asking with specific keywords (such as RTI, free legal aid, consumer rights, arrest, wages, or domestic violence). ${HELPLINE_SENTENCES.en}`,
  hi: `आपके प्रश्न से मेल खाने वाली सटीक सत्यापित मार्गदर्शिका नहीं मिली। कृपया स्पष्ट शब्दों (जैसे RTI, निःशुल्क कानूनी सहायता, उपभोक्ता अधिकार, गिरफ्तारी, मजदूरी, या घरेलू हिंसा) के साथ पूछें। ${HELPLINE_SENTENCES.hi}`,
  kn: `ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಹೊಂದಿಕೆಯಾಗುವ ನಿಖರವಾದ ಪರಿಶೀಲಿತ ಮಾರ್ಗದರ್ಶಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿರ್ದಿಷ್ಟ ಪದಗಳೊಂದಿಗೆ (ಉದಾ. RTI, ಉಚಿತ ಕಾನೂನು ನೆರವು, ಗ್ರಾಹಕ ಹಕ್ಕುಗಳು) ಕೇಳಿ. ${HELPLINE_SENTENCES.kn}`,
  ta: `உங்கள் கேள்விக்குப் பொருந்தும் சரிபார்க்கப்பட்ட வழிகாட்டி கிடைக்கவில்லை. தயவுசெய்து குறிப்பிட்ட சொற்களுடன் (RTI, இலவச சட்ட உதவி, நுகர்வோர் உரிமைகள்) கேட்கவும். ${HELPLINE_SENTENCES.ta}`,
  te: `మీ ప్రశ్నకు సరిపోయే ధృవీకరించబడిన గైడ్ కనుగొనబడలేదు. దయచేసి నిర్దిష్ట పదాలతో (RTI, ఉచిత న్యాయ సహాయం, వినియోగదారు హక్కులు) అడగండి. ${HELPLINE_SENTENCES.te}`,
  mr: `तुमच्या प्रश्नाशी जुळणारे अचूक सत्यापित मार्गदर्शन सापडले नाही. कृपया विशिष्ट शब्दांसह (उदा. RTI, मोफत कायदेशीर मदत, ग्राहक हक्क) विचारा. ${HELPLINE_SENTENCES.mr}`,
};

function isSupportedLocale(value: string): value is SupportedChatLocale {
  return SUPPORTED_LOCALES.includes(value as SupportedChatLocale);
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'what',
  'how',
  'are',
  'can',
  'you',
  'your',
  'does',
  'did',
  'from',
  'this',
  'that',
  'have',
  'has',
  'was',
  'were',
  'will',
  'would',
  'should',
  'could',
  'about',
  'in',
  'on',
  'at',
  'please',
  'help',
  'need',
  'want',
  'get',
  'tell',
]);

const MULTILINGUAL_SYNONYMS: ReadonlyArray<[RegExp, string]> = [
  [/आरटीआई|सूचना का अधिकार|ಆರ್‌ಟಿಐ|ಮಾಹಿತಿ ಹಕ್ಕು|ஆர்\.?டி\.?ஐ|தகவல் அறியும் உரிமை|ఆర్టీఐ|సమాచార హక్కు|माहिती अधिकार/i, 'rti information'],
  [/कानूनी सहायता|विधिक सहायता|वकील|नालसा|ಕಾನೂನು ನೆರವು|ವಕೀಲ|ನಲ್ಸಾ|சட்ட உதவி|வழக்கறிஞர்|நல்சா|న్యాయ సహాయం|న్యాయవాది|నల్సా|कायदेशीर मदत|विधी सहाय्य/i, 'legal aid nalsa lawyer'],
  [/उपभोक्ता|शिकायत|ಗ್ರಾಹಕ|ದೂರು|நுகர்வோர்|புகார்|వినియోగదారు|ఫిర్యాదు|ग्राहक|तक्रार/i, 'consumer protection complaint'],
  [/घरेलू हिंसा|महिला|सुरक्षा|ಕೌಟುಂಬಿಕ ಹಿಂಸೆ|ಮಹಿಳೆ|குடும்ப வன்முறை|பெண்|గృహ హింస|మహిళ|कौटुंबिक हिंसाचार|महिला/i, 'domestic violence women protection'],
  [/गिरफ्तार|पुलिस|एफआईआर|ಜಾಮೀನು|ಬಂಧನ|ಪೊಲೀಸ್|கைது|காவல்|అరెస్టు|పోలీసు|अटक|पोलीस/i, 'arrest detention police'],
  [/वरिष्ठ नागरिक|माता-पिता|ಹಿರಿಯ ನಾಗರಿಕ|மூத்த குடிமக்கள்|సీనియర్ సిటిజన్|ज्येष्ठ नागरिक/i, 'senior citizen maintenance'],
  [/साइबर|ऑनलाइन धोखाधड़ी|ಸೈಬರ್|சைபர்|సైబర్|सायबर/i, 'cybercrime reporting'],
  [/मौलिक अधिकार|संविधान|ಮೂಲಭೂತ ಹಕ್ಕು|அடிப்படை உரிமை|ప్రాథమిక హక్కు|मूलभूत हक्क/i, 'fundamental rights constitution'],
];

function expandMultilingualQuery(value: string): string {
  const extras = MULTILINGUAL_SYNONYMS.filter(([pattern]) =>
    pattern.test(value),
  ).map(([, keywords]) => keywords);
  return extras.length ? `${value} ${extras.join(' ')}` : value;
}

function tokenize(value: string): string[] {
  const expanded = expandMultilingualQuery(value);
  return [
    ...new Set(
      expanded
        .toLocaleLowerCase()
        .match(/[\p{L}\p{N}]{2,}/gu)
        ?.filter((term) => !STOP_WORDS.has(term)) || [],
    ),
  ];
}

function safeHost(value: string): string {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function extractTrustedReferenceUrl(reference: string): string | undefined {
  const domain = reference.match(
    /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|nic\.in)\b/,
  )?.[0];
  if (!domain) {
    return undefined;
  }
  const url = `https://${domain}`;
  return isTrustedOfficialUrl(url) ? url : undefined;
}

function latestVerifiedDate(citations: Citation[]): string | undefined {
  return citations
    .map((citation) => citation.lastVerified)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
}

function isEmergencyQuestion(message: string): boolean {
  return /\b(emergency|urgent|danger|domestic violence|abuse|threat|attack|beaten)\b|आपात|तत्काल|खतरा|घरेलू हिंसा|मारपीट|धमकी|हमला|ತುರ್ತು|ಅಪಾಯ|ಹಿಂಸೆ|ಬೆದರಿಕೆ|ಹಲ್ಲೆ|அவசர|ஆபத்து|வன்முறை|அச்சுறுத்தல்|தாக்குதல்|అత్యవసర|ప్రమాదం|హింస|బెదిరింపు|దాడి|आपत्कालीन|धोका|हिंसा|धमकी|हल्ला/i.test(
    message,
  );
}

function isLegalAidQuestion(message: string): boolean {
  return /legal aid|legal services?(?: authority)?|free lawyer|free legal|cannot afford|nalsa|dlsa|निःशुल्क कानूनी सहायता|मुफ़्त कानूनी सहायता|वकील|नालसा|ಉಚಿತ ಕಾನೂನು ನೆರವು|ನಲ್ಸಾ|விலையில்லா சட்ட உதவி|இலவச சட்ட உதவி|வழக்கறிஞர்|நல்சா|ఉచిత న్యాయ సహాయం|న్యాయవాది|నల్సా|मोफत कायदेशीर मदत|वकील|नालसा/i.test(
    message,
  );
}

function appendEmergencyNotice(
  answer: string,
  locale: SupportedChatLocale,
  isEmergency: boolean,
): string {
  if (!isEmergency || answer.includes(EMERGENCY_NOTICES[locale])) {
    return answer;
  }
  return `${EMERGENCY_NOTICES[locale]}\n\n${answer}`;
}

function withEmergencyCitation(
  citations: Citation[],
  isEmergency: boolean,
): Citation[] {
  if (
    !isEmergency ||
    citations.some((citation) => citation.url === 'https://112.gov.in')
  ) {
    return citations;
  }
  return [
    ...citations,
    {
      title: 'Emergency response service',
      authority: 'Government of India',
      url: 'https://112.gov.in',
      jurisdiction: 'IN',
    },
  ];
}

function appendLocalizedHelpline(
  answer: string,
  locale: SupportedChatLocale,
): string {
  const sentence = HELPLINE_SENTENCES[locale];
  return answer.includes(sentence) ? answer : `${answer}\n\n${sentence}`;
}
