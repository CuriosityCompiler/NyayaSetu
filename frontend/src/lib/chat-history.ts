import type { SupportedLocale } from '@/lib/i18n';
import type {
  ChatResource,
  Citation,
  TranslationStatus,
} from '@/components/chat/ChatMessage';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  inputSource?: 'text' | 'voice';
  resources?: ChatResource[];
  citations?: Citation[];
  isEmergency?: boolean;
  isTranslationFallback?: boolean;
  translationStatus?: TranslationStatus;
  sourceText?: string;
  sourceLanguage?: string;
  jurisdiction?: string;
  lastVerified?: string;
  suggestedActions?: string[];
  timestamp: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  locale: SupportedLocale;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageItem[];
}

const CONVERSATIONS_KEY = 'nyaya_chat_conversations_v1';
const ACTIVE_ASSISTANT_KEY = 'nyaya_active_conversation_assistant';
const ACTIVE_WIDGET_KEY = 'nyaya_active_conversation_widget';
const MAX_CONVERSATIONS = 25;

export function createConversationId(): string {
  return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function deriveConversationTitle(
  messages: ChatMessageItem[],
  fallbackTitle: string,
): string {
  const firstUserMsg = messages.find((m) => m.role === 'user' && m.content.trim());
  if (!firstUserMsg) return fallbackTitle;
  const text = firstUserMsg.content.trim();
  return text.length > 48 ? `${text.slice(0, 45)}...` : text;
}

export function hasUserMessages(messages: ChatMessageItem[]): boolean {
  return messages.some((m) => m.role === 'user');
}

export function loadConversations(): ChatConversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatConversation =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          Array.isArray(item.messages),
      )
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  } catch {
    return [];
  }
}

export function saveConversation(conversation: ChatConversation): ChatConversation[] {
  if (typeof window === 'undefined') return [];
  const existing = loadConversations().filter((c) => c.id !== conversation.id);
  const next = [conversation, ...existing].slice(0, MAX_CONVERSATIONS);
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully.
  }
  return next;
}

export function deleteConversation(id: string): ChatConversation[] {
  if (typeof window === 'undefined') return [];
  const next = loadConversations().filter((c) => c.id !== id);
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
  return next;
}

export function getActiveConversationId(
  surface: 'assistant' | 'widget',
): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(
      surface === 'assistant' ? ACTIVE_ASSISTANT_KEY : ACTIVE_WIDGET_KEY,
    );
  } catch {
    return null;
  }
}

export function setActiveConversationId(
  surface: 'assistant' | 'widget',
  id: string,
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      surface === 'assistant' ? ACTIVE_ASSISTANT_KEY : ACTIVE_WIDGET_KEY,
      id,
    );
  } catch {
    // Ignore storage errors.
  }
}
