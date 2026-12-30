'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bot,
  Send,
  Phone,
  Sparkles,
  Plus,
  History,
  Trash2,
  Mic,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import api from '@/lib/api';
import { getChatErrorTranslationKey } from '@/lib/chat-error';
import { ChatMessage } from '@/components/chat/ChatMessage';
import {
  MicButton,
  VoiceLanguageSelect,
  VoiceMuteButton,
  VoiceStatusBanner,
} from '@/components/chat/VoiceControls';
import {
  buildSpokenResponseText,
  useVoiceInput,
  useVoiceOutput,
} from '@/lib/voice';
import { detectLanguageSwitchCommand } from '@/lib/voice-language';
import { VOICE_TRANSLATIONS } from '@/lib/voice-i18n';
import {
  ChatConversation,
  ChatMessageItem,
  createConversationId,
  deleteConversation,
  deriveConversationTitle,
  getActiveConversationId,
  hasUserMessages,
  loadConversations,
  saveConversation,
  setActiveConversationId,
} from '@/lib/chat-history';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

function createWelcomeMessage(welcomeText: string, actions: string[]): ChatMessageItem {
  return {
    id: 'welcome',
    role: 'assistant',
    content: welcomeText,
    citations: [
      {
        title: 'National Legal Aid Scheme',
        authority: 'NALSA',
        phone: '15100',
        url: 'https://nalsa.gov.in',
      },
    ],
    suggestedActions: actions,
    timestamp: 'Just now',
  };
}

export default function AssistantPage() {
  const { t, locale, setLocale } = useI18n();

  const buildWelcome = useCallback(
    () =>
      createWelcomeMessage(t('chat.welcome'), [
        t('chat.actionAid'),
        t('chat.actionRti'),
        t('chat.actionConsumer'),
        t('chat.actionSafety'),
      ]),
    [t],
  );

  const [conversationId, setConversationId] = useState<string>(() =>
    createConversationId(),
  );
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [
    createWelcomeMessage('', []),
  ]);
  const [input, setInput] = useState('');
  const [inputSource, setInputSource] = useState<'text' | 'voice'>('text');
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const hydratedRef = useRef(false);

  const voiceOutput = useVoiceOutput(locale);

  const voiceInput = useVoiceInput({
    locale,
    onTranscriptChange: (nextValue) => {
      setInput(nextValue);
      setInputSource('voice');
    },
    onBeforeStart: () => {
      voiceOutput.stop();
    },
  });

  // Restore saved conversations and active transcript on mount
  useEffect(() => {
    const saved = loadConversations();
    setConversations(saved);
    const activeId = getActiveConversationId('assistant');
    const active = activeId ? saved.find((c) => c.id === activeId) : undefined;
    if (active && active.messages.length > 0) {
      setConversationId(active.id);
      setMessages(active.messages);
    } else {
      const newId = createConversationId();
      setConversationId(newId);
      setActiveConversationId('assistant', newId);
      setMessages([buildWelcome()]);
    }
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep welcome message localized
  useEffect(() => {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === 'welcome'
          ? {
              ...message,
              content: t('chat.welcome'),
              suggestedActions: [
                t('chat.actionAid'),
                t('chat.actionRti'),
                t('chat.actionConsumer'),
                t('chat.actionSafety'),
              ],
            }
          : message,
      ),
    );
  }, [locale, t]);

  // Persist conversation transcript whenever user/assistant messages change
  useEffect(() => {
    if (!hydratedRef.current || !hasUserMessages(messages)) return;
    const now = new Date().toISOString();
    const existing = loadConversations().find((c) => c.id === conversationId);
    const updatedList = saveConversation({
      id: conversationId,
      title: deriveConversationTitle(messages, t('assistant.titlePage')),
      locale,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      messages,
    });
    setConversations(updatedList);
  }, [conversationId, locale, messages, t]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStartNewConversation = () => {
    voiceInput.stopRecording();
    voiceOutput.stop();
    const newId = createConversationId();
    setConversationId(newId);
    setActiveConversationId('assistant', newId);
    setMessages([buildWelcome()]);
    setInput('');
    setInputSource('text');
  };

  const handleSelectConversation = (conv: ChatConversation) => {
    voiceInput.stopRecording();
    voiceOutput.stop();
    setConversationId(conv.id);
    setActiveConversationId('assistant', conv.id);
    setMessages(conv.messages);
    setInput('');
    setInputSource('text');
  };

  const handleDeleteConversation = (
    e: React.MouseEvent,
    targetId: string,
  ) => {
    e.stopPropagation();
    const remaining = deleteConversation(targetId);
    setConversations(remaining);
    if (targetId === conversationId) {
      if (remaining.length > 0) {
        handleSelectConversation(remaining[0]);
      } else {
        handleStartNewConversation();
      }
    }
  };

  const handleSend = async (
    text: string,
    explicitSource?: 'text' | 'voice',
  ) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    if (
      voiceInput.status === 'recording' ||
      voiceInput.status === 'requesting'
    ) {
      voiceInput.stopRecording();
    }

    const resolvedSource = explicitSource ?? inputSource;
    const langCommand = detectLanguageSwitchCommand(trimmed);
    const activeLocale = langCommand?.targetLocale || locale;

    const userMsg: ChatMessageItem = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      inputSource: resolvedSource,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setInputSource('text');

    if (langCommand) {
      voiceOutput.stop();
      setLocale(langCommand.targetLocale);

      if (!langCommand.remainingQuery) {
        const botMsgId = (Date.now() + 1).toString();
        const confirmationText =
          VOICE_TRANSLATIONS[langCommand.targetLocale]['voice.languageSwitched'] ||
          t('voice.languageSwitched');
        const botMsg: ChatMessageItem = {
          id: botMsgId,
          role: 'assistant',
          content: confirmationText,
          sourceLanguage: langCommand.targetLocale,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        setMessages((prev) => [...prev, botMsg]);
        if (!voiceOutput.isMuted && voiceOutput.isSupported) {
          voiceOutput.speak(
            botMsgId,
            confirmationText,
            langCommand.targetLocale,
          );
        }
        return;
      }
    }

    const queryText = langCommand?.remainingQuery || trimmed;
    setIsLoading(true);

    try {
      const res = await api.post(
        '/chat/query',
        {
          message: queryText,
          locale: activeLocale,
        },
        { timeout: 210_000 },
      );

      const data = res.data;
      const botMsgId = (Date.now() + 1).toString();
      const botMsg: ChatMessageItem = {
        id: botMsgId,
        role: 'assistant',
        content: data.answer || t('chat.thanks'),
        resources: data.resources || [],
        citations: data.citations || [],
        isEmergency: data.isEmergency || false,
        isTranslationFallback: data.isTranslationFallback || false,
        translationStatus: data.translationStatus,
        sourceText: data.sourceText,
        sourceLanguage: data.sourceLanguage,
        jurisdiction: data.jurisdiction,
        lastVerified: data.lastVerified,
        suggestedActions: data.suggestedActions || [],
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, botMsg]);

      if (
        resolvedSource === 'voice' &&
        !voiceOutput.isMuted &&
        voiceOutput.isSupported
      ) {
        const spokenText = buildSpokenResponseText(
          botMsg.content,
          botMsg.resources,
        );
        voiceOutput.speak(
          botMsgId,
          spokenText,
          botMsg.sourceLanguage || activeLocale,
        );
      }
    } catch (error) {
      const errorMsgId = (Date.now() + 1).toString();
      const errorMsg: ChatMessageItem = {
        id: errorMsgId,
        role: 'assistant',
        content: `${t(getChatErrorTranslationKey(error))} ${t('chat.urgentHelpline')}`,
        citations: [
          {
            title: 'NALSA 24x7 Helpline',
            phone: '15100',
            authority: 'National Legal Services Authority',
          },
        ],
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const starterQuestions = [
    t('chat.actionAid'),
    t('chat.actionRti'),
    t('chat.actionConsumer'),
    t('chat.actionSafety'),
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
      {/* ─── Left Sidebar: Helpful Controls, History & Hotlines ─────── */}
      <div className="lg:w-80 shrink-0 space-y-4 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-surface border border-border">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-text-primary font-bold text-sm">
                <Bot className="w-5 h-5 text-accent" />
                <span>{t('assistant.titlePage')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <VoiceLanguageSelect
                  locale={locale}
                  compact
                  onChange={(nextLocale) => {
                    voiceInput.stopRecording();
                    voiceOutput.stop();
                    setLocale(nextLocale);
                  }}
                />
                <VoiceMuteButton
                  isMuted={voiceOutput.isMuted}
                  isSupported={voiceOutput.isSupported}
                  compact
                  onToggle={voiceOutput.toggleMute}
                />
              </div>
            </div>
            <p className="text-xs text-text-sub leading-relaxed">
              {t('assistant.descriptionPage')}
            </p>
          </div>

          {/* Conversation History */}
          <div className="p-4 rounded-xl bg-surface border border-border space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-text-sub uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-accent" />
                {t('chat.history')}
              </span>
              <button
                type="button"
                onClick={handleStartNewConversation}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:text-accent-muted transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('chat.newConversation')}
              </button>
            </div>
            {conversations.length === 0 ? (
              <p className="text-[11px] text-text-sub">{t('chat.noHistory')}</p>
            ) : (
              <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                {conversations.map((conv) => {
                  const isActive = conv.id === conversationId;
                  const hasVoice = conv.messages.some(
                    (m) => m.inputSource === 'voice',
                  );
                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectConversation(conv);
                        }
                      }}
                      className={cn(
                        'group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer border transition-colors',
                        isActive
                          ? 'bg-accent/10 border-accent/40 text-text-primary font-semibold'
                          : 'bg-surface-elevated/50 border-border/60 text-text-sub hover:bg-surface-elevated hover:text-text-primary',
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {hasVoice && (
                          <Mic className="w-3 h-3 text-accent shrink-0" />
                        )}
                        <span className="truncate">{conv.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteConversation(e, conv.id)}
                        aria-label={t('chat.deleteConversation')}
                        className="opacity-70 hover:opacity-100 hover:text-status-danger p-0.5 rounded transition-opacity shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border">
            <span className="text-[11px] font-bold text-text-sub uppercase tracking-wider block mb-2">
              {t('assistant.commonQuestions')}
            </span>
            <div className="space-y-1.5">
              {starterQuestions.map((q, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSend(q, 'text')}
                  className="w-full text-left text-xs p-2 rounded-lg bg-surface-elevated/60 hover:bg-surface-elevated text-text-primary hover:text-accent border border-border/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Emergency Panel */}
        <div className="p-4 rounded-xl bg-surface-elevated border border-border space-y-2 text-xs">
          <span className="font-bold text-text-primary block flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-accent" />{' '}
            {t('assistant.hotlines')}
          </span>
          <div className="space-y-1 text-text-sub text-[11px]">
            <div className="flex justify-between">
              <span>{t('assistant.legalAid')}</span>
              <a href="tel:15100" className="font-bold text-accent">
                15100
              </a>
            </div>
            <div className="flex justify-between">
              <span>{t('assistant.police')}</span>
              <a href="tel:112" className="font-medium text-text-primary">
                112
              </a>
            </div>
            <div className="flex justify-between">
              <span>{t('assistant.women')}</span>
              <a href="tel:181" className="font-medium text-text-primary">
                181
              </a>
            </div>
            <div className="flex justify-between">
              <span>{t('assistant.senior')}</span>
              <a href="tel:14567" className="font-medium text-text-primary">
                14567
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Right: Main Chat Console ──────────────────────────────── */}
      <div className="flex-1 bg-surface border border-border rounded-2xl shadow-panel flex flex-col overflow-hidden min-h-0">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m) => {
            const isActiveAudio = voiceOutput.activeMessageId === m.id;
            return (
              <ChatMessage
                key={m.id}
                role={m.role}
                content={m.content}
                inputSource={m.inputSource}
                resources={m.resources}
                citations={m.citations}
                isEmergency={m.isEmergency}
                isTranslationFallback={m.isTranslationFallback}
                translationStatus={m.translationStatus}
                sourceText={m.sourceText}
                sourceLanguage={m.sourceLanguage}
                jurisdiction={m.jurisdiction}
                lastVerified={m.lastVerified}
                suggestedActions={m.suggestedActions}
                timestamp={m.timestamp}
                onActionClick={(action) => handleSend(action, 'text')}
                ttsSupported={voiceOutput.isSupported}
                isSpeaking={
                  isActiveAudio && voiceOutput.playbackState === 'speaking'
                }
                isPaused={
                  isActiveAudio && voiceOutput.playbackState === 'paused'
                }
                onPlayAudio={() =>
                  voiceOutput.speak(
                    m.id,
                    buildSpokenResponseText(m.content, m.resources),
                    m.sourceLanguage || locale,
                  )
                }
                onPauseAudio={voiceOutput.pause}
                onResumeAudio={voiceOutput.resume}
                onStopAudio={voiceOutput.stop}
              />
            );
          })}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-text-sub py-2 px-3 bg-surface-elevated rounded-xl w-fit">
              <Sparkles className="w-4 h-4 text-accent animate-spin" />
              <span>{t('assistant.analyzing')}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Query Input Bar */}
        <div className="p-4 bg-surface-elevated border-t border-border">
          <VoiceStatusBanner
            inputStatus={voiceInput.status}
            errorKey={voiceInput.errorKey}
            interimText={voiceInput.interimText}
            playbackState={voiceOutput.playbackState}
            onDismissError={voiceInput.clearError}
            onPausePlayback={voiceOutput.pause}
            onResumePlayback={voiceOutput.resume}
            onStopPlayback={voiceOutput.stop}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-center gap-2 bg-surface rounded-xl border border-border focus-within:border-accent p-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => {
                const next = e.target.value;
                setInput(next);
                if (!next.trim()) {
                  setInputSource('text');
                }
              }}
              placeholder={t('assistant.placeholder')}
              className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-sub/50 px-3 py-2 focus:outline-none min-w-0"
            />
            <MicButton
              status={voiceInput.status}
              isSupported={voiceInput.isSupported}
              disabled={isLoading}
              onClick={() => voiceInput.toggleRecording(input)}
            />
            <Button
              type="submit"
              size="md"
              variant="primary"
              disabled={!input.trim() || isLoading}
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
          <div className="flex items-center justify-between text-[11px] text-text-sub pt-2 px-1">
            <span>{t('assistant.disclaimer')}</span>
            <span className="font-semibold text-accent">NALSA: 15100</span>
          </div>
        </div>
      </div>
    </div>
  );
}
