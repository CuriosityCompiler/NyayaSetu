export interface StaticChatCitation {
  title: string;
  authority: string;
  url?: string;
  phone?: string;
  jurisdiction: string;
}

export interface StaticChatResource {
  title: string;
  category: string;
  summary: string;
  body: string;
  reference: string;
  keywords: readonly string[];
  citations: StaticChatCitation[];
}

export interface StaticChatResponse {
  answer: string;
  resources: Array<Omit<StaticChatResource, 'keywords'>>;
  citations: StaticChatCitation[];
  jurisdiction: string;
  sourceLanguage: 'en';
  translationStatus: 'human_reviewed' | 'translation_unavailable';
  isTranslationFallback: boolean;
  isEmergency: boolean;
  suggestedActions: string[];
}

const HELPLINE_CITATION: StaticChatCitation = {
  title: 'NALSA legal aid helpline',
  authority: 'National Legal Services Authority',
  url: 'https://nalsa.gov.in',
  phone: '15100',
  jurisdiction: 'IN',
};

const RESOURCES: readonly StaticChatResource[] = [
  {
    title: 'Right to Information (RTI) - How to Seek Government Records',
    category: 'Transparency & Governance',
    summary:
      'The RTI Act lets citizens request information held by public authorities. The usual response period is 30 days; a life-or-liberty request has a shorter statutory timeline.',
    body:
      'Identify the public authority, describe the records you need, and submit the application through its Public Information Officer or the relevant official portal. The usual application fee is ₹10, with exemptions and different procedures in some cases. If there is no response or it is unsatisfactory, ask about the first-appeal process and its deadline.',
    reference: 'Right to Information Act, 2005 · India Code',
    keywords: ['rti', 'information', 'government records', 'public records', 'public information', 'appeal'],
    citations: [
      {
        title: 'Right to Information Act, 2005',
        authority: 'India Code',
        url: 'https://indiacode.nic.in',
        jurisdiction: 'IN',
      },
    ],
  },
  {
    title: 'Free Legal Aid in India - Who Qualifies and How to Apply',
    category: 'Legal Aid & Justice',
    summary:
      'The Legal Services Authorities Act provides free legal services to eligible people. Eligibility includes specified groups and may also depend on income limits set by law and state rules.',
    body:
      'Contact your District Legal Services Authority (DLSA), usually at the district court, or call the NALSA helpline at 15100 to ask about eligibility and how to apply. Keep relevant notices and case papers available. A legal-aid authority can confirm the current criteria for your situation.',
    reference: 'Legal Services Authorities Act, 1987 · NALSA',
    keywords: ['legal aid', 'free lawyer', 'free legal', 'cannot afford', 'nalsa', 'dlsa', 'lawyer', 'legal services'],
    citations: [HELPLINE_CITATION],
  },
  {
    title: 'Protection from Domestic Violence - Immediate Relief & Rights',
    category: 'Women & Family Rights',
    summary:
      'The Protection of Women from Domestic Violence Act, 2005 provides legal remedies that can include protection, residence, and monetary-relief orders.',
    body:
      'For immediate danger, call 112 or move to a safe place and contact local emergency services. For legal support, contact a Protection Officer, a service provider, or your DLSA. The available orders and process depend on the facts; seek help from a qualified professional.',
    reference: 'Protection of Women from Domestic Violence Act, 2005 · India Code',
    keywords: ['domestic violence', 'abuse', 'protection order', 'residence order', 'women', 'family violence'],
    citations: [
      {
        title: 'Protection of Women from Domestic Violence Act, 2005',
        authority: 'India Code',
        url: 'https://indiacode.nic.in',
        jurisdiction: 'IN',
      },
      {
        title: 'Emergency response service',
        authority: 'Government of India',
        url: 'https://112.gov.in',
        jurisdiction: 'IN',
      },
    ],
  },
  {
    title: 'Consumer Protection - Defective Products & Misleading Ads',
    category: 'Consumer Rights',
    summary:
      'The Consumer Protection Act, 2019 provides remedies for issues such as defective goods, deficient services, and unfair trade practices.',
    body:
      'Keep the bill, order details, messages, photographs, and any complaint reference. You can seek guidance from the National Consumer Helpline at 1915 and check the current online filing process before submitting a case. The appropriate commission and remedy depend on the claim and current rules.',
    reference: 'Consumer Protection Act, 2019 · National Consumer Helpline',
    keywords: ['consumer', 'defective', 'product', 'service', 'refund', 'complaint', 'e-daakhil', 'misleading'],
    citations: [
      {
        title: 'National Consumer Helpline',
        authority: 'Department of Consumer Affairs',
        url: 'https://consumerhelpline.gov.in',
        phone: '1915',
        jurisdiction: 'IN',
      },
    ],
  },
  {
    title: 'Fundamental Rights - Constitutional Protections in India',
    category: 'Fundamental Rights',
    summary:
      'Part III of the Constitution protects equality, specified freedoms, life and personal liberty, and access to constitutional remedies. The scope of each right depends on the facts and applicable law.',
    body:
      'If you believe a right was violated, note what happened, when, where, and which authority was involved. Keep copies of notices and other records, then seek advice from a lawyer or your District Legal Services Authority. The appropriate remedy and deadline depend on the specific issue.',
    reference: 'Constitution of India, Part III · India Code',
    keywords: ['fundamental rights', 'constitution', 'equality', 'freedom', 'liberty', 'article', 'rights'],
    citations: [
      {
        title: 'Constitution of India',
        authority: 'India Code',
        url: 'https://indiacode.nic.in',
        jurisdiction: 'IN',
      },
    ],
  },
  {
    title: 'Rights During Arrest and Detention',
    category: 'Fundamental Rights',
    summary:
      'Constitutional and criminal-procedure safeguards apply to arrest and detention. The procedure can depend on the circumstances and the law in force.',
    body:
      'Ask for the grounds of arrest and the name of the police station or authority. Ask to contact a lawyer and tell a trusted person where you are being taken. If you cannot afford legal help, contact your DLSA or call NALSA at 15100. Seek urgent advice about the specific case.',
    reference: 'Constitution of India, Articles 20–22 · BNSS, 2023',
    keywords: ['arrest', 'detention', 'police', 'custody', 'rights', 'lawyer', 'criminal procedure'],
    citations: [
      {
        title: 'Constitution of India',
        authority: 'India Code',
        url: 'https://indiacode.nic.in',
        jurisdiction: 'IN',
      },
      HELPLINE_CITATION,
    ],
  },
];

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'can',
  'do',
  'for',
  'how',
  'i',
  'in',
  'is',
  'me',
  'my',
  'of',
  'the',
  'to',
  'what',
  'where',
  'with',
]);

function tokenize(value: string): string[] {
  return [
    ...new Set(
      (value.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter(
        (term) => !STOP_WORDS.has(term),
      ),
    ),
  ];
}

function isEmergencyQuestion(message: string): boolean {
  return /\b(emergency|urgent|danger|domestic violence|abuse|threat|attack|beaten)\b|आपात|तत्काल|खतरा|घरेलू हिंसा|मारपीट|धमकी|हमला|ತುರ್ತು|ಅಪಾಯ|ಹಿಂಸೆ|ಬೆದರಿಕೆ|ಹಲ್ಲೆ|அவசர|ஆபத்து|வன்முறை|அச்சுறுத்தல்|தாக்குதல்|అత్యవసర|ప్రమాదం|హింస|బెదిరింపు|దాడి|आपत्कालीन|धोका|हिंसा|हल्ला/i.test(
    message,
  );
}

export function getStaticChatResponse(
  message: string,
  locale: string,
): StaticChatResponse {
  const searchTerms = tokenize(message);
  const matches = RESOURCES.map((resource) => {
    const searchableTerms = new Set(
      tokenize(
        [
          resource.title,
          resource.category,
          resource.summary,
          resource.body,
          ...resource.keywords,
        ].join(' '),
      ),
    );
    const score = searchTerms.reduce(
      (total, term) => total + Number(searchableTerms.has(term)),
      0,
    );
    return { resource, score };
  })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map(({ resource }) => resource);

  const isEmergency = isEmergencyQuestion(message);
  const citations = [
    ...new Map(
      matches
        .flatMap((resource) => resource.citations)
        .concat(
          isEmergency
            ? [
                {
                  title: 'Emergency response service',
                  authority: 'Government of India',
                  url: 'https://112.gov.in',
                  jurisdiction: 'IN',
                },
              ]
            : [],
        )
        .map((citation) => [`${citation.title}:${citation.url}`, citation]),
    ).values(),
  ];
  const isTranslationFallback = locale !== 'en';
  const responseResources = matches.map(({ keywords: _keywords, ...resource }) => resource);
  const answer = matches.length
    ? `Found ${matches.length} approved legal guide${matches.length === 1 ? '' : 's'} that may help. This assistant provides general information, not legal advice.`
    : 'I could not find a matching guide in the available static resources. Try keywords such as RTI, free legal aid, consumer rights, arrest, or domestic violence. For legal-aid help, call 15100.';

  return {
    answer: isEmergency
      ? `If you are in immediate danger, call 112 now. Women's Helpline: 181. Childline: 1098.\n\n${answer}`
      : answer,
    resources: responseResources,
    citations,
    jurisdiction: 'IN',
    sourceLanguage: 'en',
    translationStatus: isTranslationFallback
      ? 'translation_unavailable'
      : 'human_reviewed',
    isTranslationFallback,
    isEmergency,
    suggestedActions: [],
  };
}
