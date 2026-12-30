'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bot,
  X,
  Send,
  Phone,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import api from '@/lib/api';
import { getChatErrorTranslationKey } from '@/lib/chat-error';
import { ChatMessage } from './ChatMessage';
import {
  MicButton,
  VoiceLanguageSelect,
  VoiceMuteButton,
  VoiceStatusBanner,
} from './VoiceControls';
import {
  buildSpokenResponseText,
  useVoiceInput,
  useVoiceOutput,
} from '@/lib/voice';
import { detectLanguageSwitchCommand } from '@/lib/voice-language';
import { VOICE_TRANSLATIONS } from '@/lib/voice-i18n';
import {
  ChatMessageItem,
  createConversationId,
  deriveConversationTitle,
  getActiveConversationId,
  hasUserMessages,
  loadConversations,
  saveConversation,
  setActiveConversationId,
} from '@/lib/chat-history';
import { Button } from '../ui/Button';

function createInitialWidgetMessage(
  welcomeText: string,
  actions: string[],
): ChatMessageItem {
  return {
    id: 'initial',
    role: 'assistant',
    content: welcomeText,
    citations: [
      {
        title: 'National Legal Aid Helpline',
        authority: 'NALSA',
        phone: '15100',
        url: 'https://nalsa.gov.in',
      },
    ],
    suggestedActions: actions,
    timestamp: 'Just now',
  };
}

export function ChatWidget() {
  const { t, locale, setLocale } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [inputSource, setInputSource] = useState<'text' | 'voice'>('text');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string>(() =>
    createConversationId(),
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hydratedRef = useRef(false);

  const buildWelcome = useCallback(
    () =>
      createInitialWidgetMessage(t('chat.welcome'), [
        t('chat.actionAid'),
        t('chat.actionRti'),
        t('chat.actionConsumer'),
        t('chat.actionSafety'),
      ]),
    [t],
  );

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [
    createInitialWidgetMessage('', []),
  ]);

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

  // Restore saved widget conversation on mount
  useEffect(() => {
    const saved = loadConversations();
    const activeId = getActiveConversationId('widget');
    const active = activeId ? saved.find((c) => c.id === activeId) : undefined;
    if (active && active.messages.length > 0) {
      setConversationId(active.id);
      setMessages(active.messages);
    } else {
      const newId = createConversationId();
      setConversationId(newId);
      setActiveConversationId('widget', newId);
      setMessages([buildWelcome()]);
    }
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === 'initial'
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

  // Persist widget conversation transcript
  useEffect(() => {
    if (!hydratedRef.current || !hasUserMessages(messages)) return;
    const now = new Date().toISOString();
    const existing = loadConversations().find((c) => c.id === conversationId);
    saveConversation({
      id: conversationId,
      title: deriveConversationTitle(messages, 'NyayaMitra'),
      locale,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      messages,
    });
  }, [conversationId, locale, messages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleClose = () => {
    voiceInput.stopRecording();
    voiceOutput.stop();
    setIsOpen(false);
  };

  const handleNewConversation = () => {
    voiceInput.stopRecording();
    voiceOutput.stop();
    const newId = createConversationId();
    setConversationId(newId);
    setActiveConversationId('widget', newId);
    setMessages([buildWelcome()]);
    setInput('');
    setInputSource('text');
  };

  const handleSend = async (
    messageText: string,
    explicitSource?: 'text' | 'voice',
  ) => {
    const text = messageText.trim();
    if (!text || isLoading) return;

    if (
      voiceInput.status === 'recording' ||
      voiceInput.status === 'requesting'
    ) {
      voiceInput.stopRecording();
    }

    const resolvedSource = explicitSource ?? inputSource;
    const langCommand = detectLanguageSwitchCommand(text);
    const activeLocale = langCommand?.targetLocale || locale;

    const userMessage: ChatMessageItem = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      inputSource: resolvedSource,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setInputSource('text');

    if (langCommand) {
      voiceOutput.stop();
      setLocale(langCommand.targetLocale);

      if (!langCommand.remainingQuery) {
        const botMessageId = (Date.now() + 1).toString();
        const confirmationText =
          VOICE_TRANSLATIONS[langCommand.targetLocale]['voice.languageSwitched'] ||
          t('voice.languageSwitched');
        const botMessage: ChatMessageItem = {
          id: botMessageId,
          role: 'assistant',
          content: confirmationText,
          sourceLanguage: langCommand.targetLocale,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        setMessages((prev) => [...prev, botMessage]);
        if (!voiceOutput.isMuted && voiceOutput.isSupported) {
          voiceOutput.speak(
            botMessageId,
            confirmationText,
            langCommand.targetLocale,
          );
        }
        return;
      }
    }

    const queryText = langCommand?.remainingQuery || text;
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
      const botMessageId = (Date.now() + 1).toString();
      const botMessage: ChatMessageItem = {
        id: botMessageId,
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

      setMessages((prev) => [...prev, botMessage]);

      if (
        resolvedSource === 'voice' &&
        !voiceOutput.isMuted &&
        voiceOutput.isSupported
      ) {
        const spokenText = buildSpokenResponseText(
          botMessage.content,
          botMessage.resources,
        );
        voiceOutput.speak(
          botMessageId,
          spokenText,
          botMessage.sourceLanguage || activeLocale,
        );
      }
    } catch (error) {
      const errorMessage: ChatMessageItem = {
        id: (Date.now() + 1).toString(),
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
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActionClick = (action: string) => {
    handleSend(action, 'text');
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-accent text-text-inverse font-bold text-xs rounded-full shadow-lg hover:bg-accent-muted hover:shadow-xl active:scale-95 transition-all duration-200 border border-accent/20"
          aria-label={t('chat.openLabel')}
        >
          <Bot className="w-5 h-5" />
          <span>{t('chat.open')}</span>
          <span className="w-2 h-2 rounded-full bg-white/80" />
        </button>
      )}

      {/* Slide-up Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-full sm:max-w-[420px] h-[min(580px,calc(100vh-2rem))] bg-surface border border-border rounded-2xl shadow-panel flex flex-col overflow-hidden animate-slide-up backdrop-blur-xl">
          {/* Header */}
          <div className="bg-surface-elevated px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-text-primary truncate">
                    NyayaMitra
                  </span>
                  <span className="text-[9px] bg-accent/20 text-accent font-semibold px-1.5 py-0.2 rounded shrink-0">
                    {t('chat.verifiedAi')}
                  </span>
                </div>
                <span className="text-[10px] text-text-sub truncate">
                  {t('chat.grounded')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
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
              <button
                type="button"
                onClick={handleNewConversation}
                className="p-1.5 rounded-lg text-text-sub hover:text-accent hover:bg-surface transition-colors"
                aria-label={t('chat.newConversation')}
                title={t('chat.newConversation')}
              >
                <Plus className="w-4 h-4" />
              </button>
              <a
                href="tel:15100"
                className="p-1.5 rounded-lg text-text-sub hover:text-accent hover:bg-surface text-[10px] flex items-center gap-1"
                title={t('chat.call')}
              >
                <Phone className="w-3.5 h-3.5 text-accent" />
                <span className="hidden sm:inline">15100</span>
              </a>
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg text-text-sub hover:text-text-primary hover:bg-surface transition-colors"
                aria-label={t('chat.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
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
                  onActionClick={handleActionClick}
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
              <div className="flex items-center gap-2 text-xs text-text-sub py-2 px-3 bg-surface-elevated/40 rounded-xl w-fit">
                <Sparkles className="w-3.5 h-3.5 text-accent animate-spin" />
                <span>{t('chat.searching')}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-3 bg-surface-elevated/80 border-t border-border">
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
              className="flex items-center gap-1.5 bg-surface rounded-xl border border-border focus-within:border-accent p-1.5"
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
                placeholder={t('chat.placeholder')}
                className="flex-1 bg-transparent text-xs text-text-primary placeholder:text-text-sub/50 px-2.5 py-1.5 focus:outline-none min-w-0"
              />
              <MicButton
                status={voiceInput.status}
                isSupported={voiceInput.isSupported}
                disabled={isLoading}
                compact
                onClick={() => voiceInput.toggleRecording(input)}
              />
              <Button
                type="submit"
                size="sm"
                variant="primary"
                disabled={!input.trim() || isLoading}
                className="rounded-lg h-8 px-2.5"
              >
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
            <div className="flex items-center justify-between text-[10px] text-text-sub/70 px-1 pt-1.5">
              <span>{t('chat.disclaimer')}</span>
              <a href="tel:15100" className="hover:text-accent font-medium">
                {t('chat.call')}: 15100
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
