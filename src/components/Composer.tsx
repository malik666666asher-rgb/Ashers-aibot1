import React, { useEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import type { LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_PACKS } from '../config/languages';

interface ComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  isGenerating: boolean;
  isDownloading: boolean;
  disabled: boolean;
  language: LanguageMode;
}

export const Composer: React.FC<ComposerProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  isDownloading,
  disabled,
  language,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pack = LANGUAGE_PACKS[language];
  const dir = value.trim() ? detectTextDirection(value, pack.dir) : pack.dir;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 156);
    el.style.height = `${Math.max(44, nextHeight)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends on desktop hardware keyboards; mobile uses newline safely
    const isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (e.key === 'Enter' && !e.shiftKey && !isTouchDevice) {
      e.preventDefault();
      if (!isGenerating && !disabled && value.trim()) {
        onSend();
      }
    }
  };

  const canSend = value.trim().length > 0 && !disabled && !isDownloading;

  return (
    <div className="w-full px-3 sm:px-6 pt-2 pb-safe bg-gradient-to-t from-[#0B0D10] via-[#0B0D10] to-[#0B0D10]/0">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-end gap-2 rounded-3xl bg-[#161920] border border-white/[0.1] focus-within:border-[#10A37F]/60 transition-colors p-2 pl-4 shadow-lg shadow-black/30">
          <textarea
            ref={textareaRef}
            rows={1}
            dir={dir}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isDownloading ? 'Loading local AI model...' : pack.placeholder}
            aria-label="Message input"
            className="flex-1 min-h-[44px] max-h-[156px] py-2.5 bg-transparent text-[15px] leading-relaxed text-[#F3F4F6] placeholder:text-zinc-500 resize-none focus:outline-none disabled:opacity-50"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={pack.stopBtn}
              title={pack.stopBtn}
              className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full bg-white text-[#0B0D10] hover:bg-zinc-200 active:scale-95 transition-all"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend}
              aria-label="Send message"
              title="Send message"
              className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full bg-[#10A37F] hover:bg-[#14B88F] disabled:bg-white/[0.08] disabled:text-zinc-500 text-[#041410] active:scale-95 transition-all"
            >
              <ArrowUp className="w-5 h-5 stroke-[2.4]" />
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-zinc-500 leading-snug px-2">
          {pack.localNote}
        </p>
      </div>
    </div>
  );
};
