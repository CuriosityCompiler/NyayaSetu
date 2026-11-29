import {
  ApprovalState,
  ContentLocale,
  ReviewState,
  TopicStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatQueryDto } from './dto/chat-query.dto';
import { ChatService } from './chat.service';
import { isTrustedOfficialUrl } from '../common/utils/official-url';

type SupportedChatLocale = 'en' | 'hi' | 'kn' | 'ta' | 'te' | 'mr';

const verifiedAt = new Date('2025-01-02T00:00:00.000Z');

function translation(
  locale: ContentLocale,
  officialSourceUrl: string | null = null,
) {
  return {
    locale,
    title:
      locale === ContentLocale.en
        ? 'Right to Information'
        : 'ಸ್ಥಳೀಯ ಭಾಷೆಯ ಮಾಹಿತಿ ಹಕ್ಕು',
    summary: 'The RTI process has a 30 day response period and a ₹10 fee.',
    body: 'Section 7 provides a 30 day response period. Keep % and & symbols unchanged.',
    reviewState: ReviewState.APPROVED,
    reviewedById: 'reviewer-1' as string | null,
    officialSourceUrl,
    reviewedBy: { role: 'REVIEWER' } as { role: string } | null,
  };
}

function topic(translations = [translation(ContentLocale.en)]) {
  return {
    slug: 'right-to-information-rti',
    category: 'Transparency & Governance',
    contents: [
      {
        id: 'content-1',
        jurisdiction: 'IN',
        sourceReference: 'Right to Information Act, 2005 · indiacode.nic.in',
        updatedAt: verifiedAt,
        translations,
      },
    ],
  };
}

function makeService(options?: {
  topics?: ReturnType<typeof topic>[];
  translations?: ReturnType<typeof translation>[];
  officialSources?: Array<{
    authority: string;
    url: string;
    lastVerified: Date | null;
  }>;
  legalAidContacts?: Array<{
    authority: string;
    state: string;
    district: string | null;
    email?: string | null;
    hours?: string | null;
    phone: string;
    address: string;
    sourceUrl: string | null;
    lastVerified: Date | null;
  }>;
}) {
  const prisma = {
    legalTopic: {
      findMany: jest
        .fn()
        .mockResolvedValue(
          options?.topics || [topic(options?.translations)],
        ),
    },
    officialSource: {
      findMany: jest.fn().mockResolvedValue(
        options?.officialSources || [
          {
            authority: 'India Code',
            url: 'https://indiacode.nic.in',
            lastVerified: verifiedAt,
          },
          {
            authority: 'National Legal Services Authority (NALSA)',
            url: 'https://nalsa.gov.in/legal-aid',
            lastVerified: verifiedAt,
          },
        ],
      ),
    },
    chatFeedback: { create: jest.fn() },
    legalAidContact: {
      findMany: jest.fn().mockResolvedValue(options?.legalAidContacts || []),
    },
  } as unknown as PrismaService;

  return {
    service: new ChatService(prisma),
    prisma,
  };
}

describe('ChatService', () => {
  it('searches published approved resources by keyword and returns the matching database record', async () => {
    const consumerGuide = {
      ...topic([
        {
          ...translation(ContentLocale.en),
          title: 'Consumer Complaint Guide',
          summary: 'How to file a consumer complaint',
          body: 'Consumer forum filing steps.',
        },
      ]),
      slug: 'consumer-rights',
      category: 'Consumer Rights',
    };
    const { service, prisma } = makeService({
      topics: [topic(), consumerGuide],
    });

    const result = await service.handleQuery({
      message: 'consumer complaint',
      locale: 'en',
    } as ChatQueryDto);

    expect(result.resources).toHaveLength(1);
    expect(result.resources[0]).toMatchObject({
      title: 'Consumer Complaint Guide',
      summary: 'How to file a consumer complaint',
      body: 'Consumer forum filing steps.',
    });
    expect(prisma.legalTopic.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: TopicStatus.PUBLISHED },
        include: {
          contents: expect.objectContaining({
            where: { approvalState: ApprovalState.APPROVED },
          }),
        },
      }),
    );
  });

  it.each<SupportedChatLocale>(['en', 'hi', 'kn', 'ta', 'te', 'mr'])(
    'returns translation provenance and verified citations for %s',
    async (locale) => {
      const translations =
        locale === 'en'
          ? [translation(ContentLocale.en)]
          : [
              translation(ContentLocale.en),
              translation(locale as ContentLocale),
            ];
      const { service } = makeService({ translations });

      const result = await service.handleQuery({
        message: 'Explain the RTI process',
        locale,
      } as ChatQueryDto);

      expect(result.translationStatus).toBe('human_reviewed');
      expect(result.resources).toHaveLength(1);
      expect(result.resources[0]).toMatchObject({
        title: expect.any(String),
        summary: expect.any(String),
        body: expect.any(String),
        category: 'Transparency & Governance',
      });
      expect(result.jurisdiction).toBe('IN');
      expect(result.lastVerified).toBe(verifiedAt.toISOString());
      expect(result.citations.length).toBeGreaterThan(0);
      expect(
        result.citations.every((citation) =>
          isTrustedOfficialUrl(citation.url || ''),
        ),
      ).toBe(true);
    },
  );

  it('returns the approved English resource when a requested translation is missing', async () => {
    const { service } = makeService();

    const result = await service.handleQuery({
      message: 'मुझे RTI प्रक्रिया बताएं',
      locale: 'hi',
    } as ChatQueryDto);

    expect(result.translationStatus).toBe('translation_unavailable');
    expect(result.resources[0].title).toBe('Right to Information');
    expect(result.resources[0].body).toContain('30 day response period');
  });

  it.each<Exclude<SupportedChatLocale, 'en'>>(['hi', 'kn', 'ta', 'te', 'mr'])(
    'returns the approved database translation for %s',
    async (locale) => {
      const { service } = makeService({
        translations: [
          translation(ContentLocale.en),
          translation(locale as ContentLocale),
        ],
      });

      const result = await service.handleQuery({
        message: 'Tell me about the RTI process',
        locale,
      } as ChatQueryDto);

      expect(result.resources[0].title).toBe('ಸ್ಥಳೀಯ ಭಾಷೆಯ ಮಾಹಿತಿ ಹಕ್ಕು');
      expect(result.translationStatus).toBe('human_reviewed');
    },
  );

  it('marks official translations only when the translation has a trusted URL', async () => {
    const { service } = makeService({
      translations: [
        translation(ContentLocale.en),
        translation(ContentLocale.hi, 'https://indiacode.nic.in'),
      ],
    });

    const result = await service.handleQuery({
      message: 'Explain the RTI process',
      locale: 'hi',
    } as ChatQueryDto);

    expect(result.translationStatus).toBe('official_translation');
    expect(result.citations[0].url).toBe('https://indiacode.nic.in');
  });

  it('does not label an untrusted translation link as official', async () => {
    const { service } = makeService({
      translations: [
        translation(ContentLocale.en),
        translation(ContentLocale.hi, 'https://not-official.example'),
      ],
    });

    const result = await service.handleQuery({
      message: 'Explain the RTI process',
      locale: 'hi',
    } as ChatQueryDto);

    expect(result.translationStatus).toBe('human_reviewed');
    expect(
      result.citations.some((citation) =>
        citation.url?.includes('not-official.example'),
      ),
    ).toBe(false);
  });

  it('discards invalid citation URLs from source records', async () => {
    const { service } = makeService({
      officialSources: [
        {
          authority: 'Fake source',
          url: 'https://not-an-official-site.example',
          lastVerified: verifiedAt,
        },
      ],
    });

    const result = await service.handleQuery({
      message: 'Explain the RTI process',
      locale: 'en',
    } as ChatQueryDto);

    expect(
      result.citations.every((citation) =>
        isTrustedOfficialUrl(citation.url || ''),
      ),
    ).toBe(true);
    expect(
      result.citations.some((citation) =>
        citation.url?.includes('not-an-official-site.example'),
      ),
    ).toBe(false);
  });

  it('retrieves only verified regional legal-aid contacts', async () => {
    const contact = {
      authority: 'District Legal Services Authority',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      email: 'dlsa.bengaluru@karnataka.gov.in',
      hours: 'Mon - Sat: 10:00 AM - 5:00 PM',
      phone: '08012345678',
      address: 'District Court',
      sourceUrl: 'https://karnataka.nalsa.gov.in',
      lastVerified: verifiedAt,
    };
    const { service, prisma } = makeService({ legalAidContacts: [contact] });

    const result = await service.handleQuery({
      message: 'RTI and free legal aid Bengaluru',
      locale: 'en',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
    } as ChatQueryDto);

    expect(result.citations).toContainEqual(
      expect.objectContaining({
        title: contact.authority,
        phone: contact.phone,
        url: contact.sourceUrl,
      }),
    );
    expect(result.resources).toContainEqual(
      expect.objectContaining({
        title: contact.authority,
        category: 'Legal Aid Directory',
        summary: 'Karnataka · Bengaluru Urban',
        body: expect.stringContaining(contact.email),
        reference: contact.sourceUrl,
      }),
    );
    expect(prisma.legalAidContact.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          verificationStatus: VerificationStatus.VERIFIED,
          OR: expect.arrayContaining([
            expect.objectContaining({
              district: {
                contains: 'bengaluru',
                mode: 'insensitive',
              },
            }),
          ]),
        }),
      }),
    );
  });

  it('returns legal-aid contact resources when no legal guide matches', async () => {
    const contact = {
      authority: 'District Legal Services Authority',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      email: 'dlsa@example.gov.in',
      hours: 'Weekdays',
      phone: '08012345678',
      address: 'District Court',
      sourceUrl: 'https://karnataka.nalsa.gov.in',
      lastVerified: verifiedAt,
    };
    const { service } = makeService({ legalAidContacts: [contact] });

    const result = await service.handleQuery({
      message: 'free legal aid in Bengaluru',
      locale: 'en',
    } as ChatQueryDto);

    expect(result.resources).toHaveLength(1);
    expect(result.resources[0].title).toBe(contact.authority);
    expect(result.resources[0].body).toContain('Address: District Court');
    expect(result.resources[0].body).toContain('Email: dlsa@example.gov.in');
    expect(result.citations).toContainEqual(
      expect.objectContaining({
        title: contact.authority,
        phone: contact.phone,
        address: contact.address,
        url: contact.sourceUrl,
      }),
    );
  });

  it('returns approved resources for an unsupported locale without a model', async () => {
    const { service } = makeService();

    const result = await service.handleQuery({
      message: 'Explain the RTI process',
      locale: 'bn',
    } as ChatQueryDto);

    expect(result.translationStatus).toBe('translation_unavailable');
    expect(result.resources[0].title).toBe('Right to Information');
    expect(result.resources[0].body).toContain('30 day response period');
  });

  it('returns helpful guidance and suggested topics for unmatched queries', async () => {
    const { service } = makeService();

    const result = await service.handleQuery({
      message: 'xylophone quantum',
      locale: 'en',
    } as ChatQueryDto);

    expect(result.answer).toContain('15100');
    expect(result.answer).not.toContain('approved source-language information is shown below');
    expect(result.resources).toHaveLength(0);
    expect(result.suggestedActions).toContain('Right to Information');
  });
});
