'use client';

import React from 'react';
import {
  Mic,
  MicOff,
  Loader2,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Square,
  AlertCircle,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANGUAGES, SupportedLocale, useI18n } from '@/lib/i18n';
import type { VoiceInputStatus, VoicePlaybackState } from '@/lib/voice';

interface MicButtonProps {
  status: VoiceInputStatus;
  isSupported: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export function MicButton({
  status,
  isSupported,
  disabled = false,
  compact = false,
  onClick,
}: MicButtonProps) {
  const { t } = useI18n();
  const isRecording = status === 'recording';
  const isRequesting = status === 'requesting';
  const isUnsupported = !isSupported || status === 'unsupported';

  const label = isUnsupported
    ? t('voice.unsupported')
    : isRecording
      ? t('voice.micStop')
      : isRequesting
        ? t('voice.requesting')
        : t('voice.micStart');

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isRequesting || isUnsupported}
      aria-label={label}
      aria-pressed={isRecording}
      title={label}
      className={cn(
        'relative inline-flex items-center justify-center rounded-lg border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:cursor-not-allowed shrink-0',
        compact ? 'h-8 w-8' : 'h-9 w-9',
        isRecording
          ? 'bg-status-danger text-white border-status-danger shadow-sm'
          : 'bg-surface-elevated text-text-secondary border-border hover:text-accent hover:border-accent/50 hover:bg-surface-hover',
      )}
    >
      {isRecording && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-lg animate-ping bg-status-danger/35 pointer-events-none"
        />
      )}
      {isRequesting ? (
        <Loader2 className="w-4 h-4 animate-spin relative z-10" />
      ) : isUnsupported ? (
        <MicOff className="w-4 h-4 relative z-10" />
      ) : (
        <Mic className="w-4 h-4 relative z-10" />
      )}
    </button>
  );
}

interface VoiceMuteButtonProps {
  isMuted: boolean;
  isSupported: boolean;
  compact?: boolean;
  onToggle: () => void;
}

export function VoiceMuteButton({
  isMuted,
  isSupported,
  compact = false,
  onToggle,
}: VoiceMuteButtonProps) {
  const { t } = useI18n();
  if (!isSupported) return null;

  const label = isMuted ? t('voice.unmute') : t('voice.mute');

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={!isMuted}
      title={label}
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs',
        isMuted
          ? 'bg-surface text-text-sub border-border hover:text-text-primary'
          : 'bg-accent/10 text-accent border-accent/30 hover:bg-accent/15',
      )}
    >
      {isMuted ? (
        <VolumeX className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Volume2 className="w-3.5 h-3.5 shrink-0" />
      )}
      <span className="hidden sm:inline font-medium">
        {isMuted ? t('voice.mutedLabel') : t('voice.unmutedLabel')}
      </span>
    </button>
  );
}

interface VoiceStatusBannerProps {
  inputStatus: VoiceInputStatus;
  errorKey: string | null;
  interimText: string;
  playbackState: VoicePlaybackState;
  onDismissError: () => void;
  onPausePlayback: () => void;
  onResumePlayback: () => void;
  onStopPlayback: () => void;
}

export function VoiceStatusBanner({
  inputStatus,
  errorKey,
  interimText,
  playbackState,
  onDismissError,
  onPausePlayback,
  onResumePlayback,
  onStopPlayback,
}: VoiceStatusBannerProps) {
  const { t } = useI18n();

  if (errorKey) {
    return (
      <div
        role="alert"
        className="mb-2 flex items-start justify-between gap-2 rounded-lg border border-status-danger/40 bg-status-danger/10 px-3 py-2 text-[11px] text-status-danger"
      >
        <div className="flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{t(errorKey)}</span>
        </div>
        <button
          type="button"
          onClick={onDismissError}
          aria-label={t('chat.close')}
          className="p-0.5 rounded hover:bg-status-danger/15 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (inputStatus === 'requesting' || inputStatus === 'recording') {
    return (
      <div
        aria-live="polite"
        className="mb-2 flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-[11px] text-text-primary"
      >
        <span
          className={cn(
            'w-2 h-2 rounded-full shrink-0',
            inputStatus === 'recording'
              ? 'bg-status-danger animate-pulse'
              : 'bg-accent animate-pulse',
          )}
        />
        <span className="font-medium truncate">
          {inputStatus === 'requesting'
            ? t('voice.requesting')
            : interimText
              ? interimText
              : t('voice.listening')}
        </span>
      </div>
    );
  }

  if (playbackState !== 'idle') {
    return (
      <div
        aria-live="polite"
        className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-[11px] text-text-primary"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="truncate font-medium">
            {playbackState === 'speaking'
              ? t('voice.speaking')
              : t('voice.paused')}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {playbackState === 'speaking' ? (
            <button
              type="button"
              onClick={onPausePlayback}
              aria-label={t('voice.pause')}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium bg-surface-elevated hover:bg-surface-hover border border-border transition-colors"
            >
              <Pause className="w-3 h-3" />
              <span>{t('voice.pause')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onResumePlayback}
              aria-label={t('voice.resume')}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium bg-accent/10 text-accent hover:bg-accent/20 border border-accent/30 transition-colors"
            >
              <Play className="w-3 h-3" />
              <span>{t('voice.resume')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStopPlayback}
            aria-label={t('voice.stop')}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium bg-surface-elevated hover:bg-status-danger/10 hover:text-status-danger border border-border transition-colors"
          >
            <Square className="w-3 h-3" />
            <span>{t('voice.stop')}</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
}

interface VoiceLanguageSelectProps {
  locale: SupportedLocale;
  compact?: boolean;
  onChange: (nextLocale: SupportedLocale) => void;
}

export function VoiceLanguageSelect({
  locale,
  compact = false,
  onChange,
}: VoiceLanguageSelectProps) {
  const { t } = useI18n();

  return (
    <select
      value={locale}
      onChange={(e) => onChange(e.target.value as SupportedLocale)}
      aria-label={t('voice.languageLabel')}
      title={t('voice.languageLabel')}
      className={cn(
        'rounded-lg border border-border bg-surface text-text-primary font-medium focus:outline-none focus:border-accent transition-colors cursor-pointer',
        compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-xs',
      )}
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.code} value={lang.code}>
          {lang.nativeName}
        </option>
      ))}
    </select>
  );
}
