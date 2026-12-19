import React, { useState } from 'react';
import { Check, Copy, AlertCircle } from 'lucide-react';
import type { ChatMessage, LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_PACKS } from '../config/languages';
import { Logo } from './Logo';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: ChatMessage;
  language: LanguageMode;
  isStreaming?: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  language,
  isStreaming = false,
}) => {
  const [copied, setCopied] = useState(false);
  const pack = LANGUAGE_PACKS[language];
  const dir = detectTextDirection(message.content, pack.dir);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy for older mobile webviews
      const ta = document.createElement('textarea');
      ta.value = message.content;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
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

  if (message.role === 'user') {
    return (
      <div className="flex justify-end w-full">
        <div
          dir={dir}
          className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-md bg-[#1A1E25] border border-white/[0.07] px-4 py-3 text-[15px] leading-relaxed text-[#F3F4F6] whitespace-pre-wrap break-words"
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 w-full">
      <div className="mt-0.5 shrink-0">
        <Logo size={28} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[13px] font-semibold text-zinc-200 tracking-tight">
            Asher AI Bot
          </span>
          {message.stopped && (
            <span className="text-xs text-zinc-500">· Stopped</span>
          )}
        </div>

        {message.error ? (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-3 text-sm text-red-200">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
            <p className="leading-relaxed">{message.error}</p>
          </div>
        ) : message.content ? (
          <div dir={dir}>
            <MarkdownRenderer content={message.content} streaming={isStreaming} />
          </div>
        ) : isStreaming ? (
          <div className="flex items-center gap-2 py-2 text-sm text-zinc-400">
            <span className="streaming-cursor" aria-hidden="true" />
            <span>Thinking on device...</span>
          </div>
        ) : null}

        {!isStreaming && message.content && (
          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? pack.copiedLabel : pack.copyLabel}
              className="min-h-[36px] px-2.5 -ml-2 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  <span className="text-[#34D399]">{pack.copiedLabel}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{pack.copyLabel}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
