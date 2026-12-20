import React, { useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  RotateCcw,
  Share2,
  Square,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import type { ChatMessage, ImageAttachment, LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_PACKS } from '../config/languages';
import { getModelById } from '../config/models';
import { sanitizeHttpsUrl } from '../services/webSearch';
import { AIOrb } from './AIOrb';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: ChatMessage;
  language: LanguageMode;
  isStreaming?: boolean;
  isSpeaking?: boolean;
  isBookmarked?: boolean;
  ttsSupported?: boolean;
  canRegenerate?: boolean;
  onSpeak?: (messageId: string, content: string) => void;
  onRegenerate?: (messageId: string) => void;
  onToggleBookmark?: (message: ChatMessage) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  language,
  isStreaming = false,
  isSpeaking = false,
  isBookmarked = false,
  ttsSupported = false,
  canRegenerate = false,
  onSpeak,
  onRegenerate,
  onToggleBookmark,
}) => {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [previewImage, setPreviewImage] = useState<ImageAttachment | null>(null);
  const pack = LANGUAGE_PACKS[language];
  const dir = detectTextDirection(message.content, pack.dir);

  const timeLabel = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = message.content;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // Ignore
      }
      document.body.removeChild(ta);
    }
  };

  const handleShare = async () => {
    if (!message.content) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Asher AI Bot Reply',
          text: message.content,
        });
        setShared(true);
        setTimeout(() => setShared(false), 1800);
      } else {
        await navigator.clipboard.writeText(message.content);
        setShared(true);
        setTimeout(() => setShared(false), 1800);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  if (message.role === 'user') {
    return (
      <>
        <div className="msg-enter flex flex-col items-end w-full gap-1.5">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2 max-w-[85%] sm:max-w-[72%]">
              {message.attachments.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setPreviewImage(img)}
                  className="group relative rounded-2xl overflow-hidden border border-white/[0.18] bg-black/40 shadow-lg"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="h-28 w-28 sm:h-36 sm:w-36 object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-[10px] text-slate-200 truncate text-left">
                    {img.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {message.content && (
            <div
              dir={dir}
              style={{
                background: 'var(--theme-user-bubble)',
                borderColor: 'var(--theme-user-border)',
              }}
              className="max-w-[86%] sm:max-w-[74%] rounded-2xl rounded-br-md border px-4 py-3 text-[15px] leading-relaxed text-white whitespace-pre-wrap break-words shadow-lg shadow-black/25 backdrop-blur-md"
            >
              {message.content}
            </div>
          )}

          <div className="flex items-center gap-2 pr-1 text-[11px] text-slate-500">
            <span>You</span>
            <span>·</span>
            <span className="tabular-nums">{timeLabel}</span>
            {message.attachments && message.attachments.length > 0 && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-cyan-300/80">
                  <ImageIcon className="w-3 h-3" />
                  Preview only
                </span>
              </>
            )}
          </div>
        </div>

        {previewImage && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
            onClick={() => setPreviewImage(null)}
          >
            <div
              className="relative max-w-2xl w-full glass-panel-strong rounded-3xl p-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close image preview"
                className="absolute top-4 right-4 z-10 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={previewImage.dataUrl}
                alt={previewImage.name}
                className="w-full max-h-[75dvh] object-contain rounded-2xl"
              />
              <div className="mt-2.5 px-2 flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="truncate">{previewImage.name}</span>
                <span className="text-amber-300 shrink-0">
                  Local preview only
                </span>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="msg-enter flex items-start gap-3 w-full">
      <div className="mt-1 shrink-0">
        <AIOrb
          size="xs"
          state={
            message.error
              ? 'error'
              : isStreaming
                ? 'generating'
                : isSpeaking
                  ? 'speaking'
                  : 'idle'
          }
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="glass-card rounded-2xl rounded-tl-md px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="text-[13px] font-bold tracking-tight text-white whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Asher AI Bot
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                · {timeLabel}
              </span>
              {message.metrics && (
                <span className="hidden sm:inline text-[11px] text-slate-400/90 tabular-nums whitespace-nowrap">
                  ·{' '}
                  {getModelById(message.metrics.modelId)?.modeName ?? message.metrics.modeId}
                  {message.metrics.tokensPerSecond
                    ? ` · ${message.metrics.tokensPerSecond} tok/s`
                    : ` · ${(message.metrics.durationMs / 1000).toFixed(1)}s`}
                </span>
              )}
              {message.stopped && (
                <span className="text-[11px] text-amber-300 whitespace-nowrap">
                  · Stopped
                </span>
              )}
            </div>
          </div>

          {message.error ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/12 border border-rose-400/25 px-3.5 py-3 text-sm text-rose-100">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              <p className="leading-relaxed">{message.error}</p>
            </div>
          ) : message.content ? (
            <div dir={dir}>
              <MarkdownRenderer content={message.content} streaming={isStreaming} />
            </div>
          ) : isStreaming ? (
            <div className="flex items-center gap-3 py-2 text-sm text-slate-300">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="typing-dot" style={{ animationDelay: '0ms' }} />
                <span className="typing-dot" style={{ animationDelay: '160ms' }} />
                <span className="typing-dot" style={{ animationDelay: '320ms' }} />
              </div>
              <span className="text-xs text-slate-400">
                Generating locally on your GPU…
              </span>
            </div>
          ) : null}

          {!isStreaming && message.sources && message.sources.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-white/[0.06] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-200/90">
                <Globe className="w-3 h-3 shrink-0" />
                <span>Sources used (Free Live Web)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {message.sources.map((src, idx) => {
                  const safeUrl = sanitizeHttpsUrl(src.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={`${safeUrl}-${idx}`}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[11px] text-cyan-100 hover:text-white transition-colors max-w-full"
                    >
                      <span className="truncate max-w-[180px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {!isStreaming && message.searchStatus === 'offline' && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-amber-200/85">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span>Offline — live online lookup unavailable; answered locally.</span>
            </div>
          )}

          {!isStreaming && (message.content || message.error) && (
            <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center gap-1">
              {message.content && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span className="text-emerald-300">{pack.copiedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{pack.copyLabel}</span>
                    </>
                  )}
                </button>
              )}

              {ttsSupported && message.content && onSpeak && (
                <button
                  type="button"
                  onClick={() => onSpeak(message.id, message.content)}
                  className={`min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    isSpeaking
                      ? 'bg-[rgba(var(--theme-secondary-rgb),0.25)] text-purple-200'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              )}

              {message.content && onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(message)}
                  className={`min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    isBookmarked
                      ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-cyan-200'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                  <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                </button>
              )}

              {canRegenerate && onRegenerate && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>
              )}

              {message.content && (
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                >
                  {shared ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-cyan-300" />
                      <span className="text-cyan-300">Shared</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
