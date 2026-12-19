import React, { useEffect, useRef } from 'react';
import {
  ArrowUp,
  ImagePlus,
  Info,
  Mic,
  MicOff,
  Square,
  X,
} from 'lucide-react';
import type { ImageAttachment, LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_PACKS } from '../config/languages';
import { createId, formatBytes } from '../services/storage';

interface ComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  isGenerating: boolean;
  isDownloading: boolean;
  disabled: boolean;
  language: LanguageMode;
  attachments: ImageAttachment[];
  onAddAttachments: (files: ImageAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  voiceSupported: boolean;
  isListening: boolean;
  interimText: string;
  voiceError: string | null;
  onToggleVoice: () => void;
  onClearVoiceError: () => void;
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export const Composer: React.FC<ComposerProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  isDownloading,
  disabled,
  language,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  voiceSupported,
  isListening,
  interimText,
  voiceError,
  onToggleVoice,
  onClearVoiceError,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pack = LANGUAGE_PACKS[language];
  const displayValue = isListening && interimText ? `${value}${value ? ' ' : ''}${interimText}` : value;
  const dir = displayValue.trim() ? detectTextDirection(displayValue, pack.dir) : pack.dir;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 152);
    el.style.height = `${Math.max(44, nextHeight)}px`;
  }, [displayValue]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (e.key === 'Enter' && !e.shiftKey && !isTouchDevice) {
      e.preventDefault();
      if (!isGenerating && !disabled && !isDownloading && (value.trim() || attachments.length > 0)) {
        onSend();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const readers: Promise<ImageAttachment | null>[] = files
      .slice(0, 4)
      .filter((f) => f.type.startsWith('image/') && f.size <= MAX_IMAGE_SIZE_BYTES)
      .map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                id: createId('img'),
                name: file.name,
                size: file.size,
                type: file.type,
                dataUrl: String(reader.result || ''),
              });
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          })
      );

    void Promise.all(readers).then((results) => {
      const valid = results.filter((x): x is ImageAttachment => Boolean(x && x.dataUrl));
      if (valid.length > 0) {
        onAddAttachments(valid);
      }
    });

    e.target.value = '';
  };

  const canSend =
    (value.trim().length > 0 || attachments.length > 0) &&
    !disabled &&
    !isDownloading;

  return (
    <div className="relative z-10 w-full px-3 sm:px-6 pt-2 pb-safe">
      <div className="max-w-3xl mx-auto space-y-2">
        {/* Voice error toast */}
        {voiceError && (
          <div className="glass-panel rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-rose-200 border-rose-400/30">
            <span className="truncate">{voiceError}</span>
            <button
              type="button"
              onClick={onClearVoiceError}
              aria-label="Dismiss voice notice"
              className="p-1 text-rose-200/70 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Attached image preview tray with honest vision notice */}
        {attachments.length > 0 && (
          <div className="glass-panel rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {attachments.map((img) => (
                <div
                  key={img.id}
                  className="relative shrink-0 rounded-xl overflow-hidden border border-white/[0.14] bg-black/50"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="h-16 w-16 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(img.id)}
                    aria-label={`Remove ${img.name}`}
                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-rose-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[9px] text-slate-200 px-1 py-0.5 truncate">
                    {formatBytes(img.size)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-start gap-1.5 text-[11px] text-amber-200/90 leading-snug px-1">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-300" />
              <span>
                Image preview saved locally. On-device WebLLM text models do not analyze image pixels yet.
              </span>
            </div>
          </div>
        )}

        {/* Floating glass composer dock */}
        <div className="glass-composer rounded-[26px] p-1.5 pl-2 flex items-end gap-1.5">
          {/* Hidden image input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            type="button"
            disabled={disabled || isDownloading}
            onClick={() => fileInputRef.current?.click()}
            title="Attach image preview (local)"
            aria-label="Attach image preview"
            className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full text-slate-300 hover:text-[var(--theme-accent)] hover:bg-white/[0.08] disabled:opacity-40 transition-colors"
          >
            <ImagePlus className="w-5 h-5" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            dir={dir}
            value={displayValue}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? 'Listening… speak now'
                : isDownloading
                  ? 'Loading local AI model…'
                  : pack.placeholder
            }
            aria-label="Message input"
            className="flex-1 min-h-[44px] max-h-[152px] py-2.5 px-1 bg-transparent text-[15px] leading-relaxed text-white placeholder:text-slate-400/80 resize-none focus:outline-none disabled:opacity-50"
          />

          {/* Voice input mic button */}
          <button
            type="button"
            disabled={!voiceSupported || disabled || isGenerating || isDownloading}
            onClick={onToggleVoice}
            title={
              voiceSupported
                ? isListening
                  ? 'Stop listening'
                  : 'Voice input'
                : 'Speech recognition not supported in this browser'
            }
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            className={`relative min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full transition-colors disabled:opacity-35 ${
              isListening
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {isListening && (
              <span
                className="absolute inset-0 rounded-full border-2 border-cyan-300 mic-ripple pointer-events-none"
                aria-hidden="true"
              />
            )}
            {voiceSupported ? (
              isListening ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )
            ) : (
              <MicOff className="w-4 h-4" />
            )}
          </button>

          {/* Animated send / stop action button */}
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={pack.stopBtn}
              title={pack.stopBtn}
              className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full bg-white text-slate-950 shadow-lg hover:bg-slate-200 active:scale-95 transition-all"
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
              className={`min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full transition-all ${
                canSend
                  ? 'btn-neon'
                  : 'bg-white/[0.08] text-slate-500 cursor-not-allowed'
              }`}
            >
              <ArrowUp className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400/80 leading-snug px-2">
          Zero AI API keys · 100% local WebLLM · Multilingual &amp; mixed-language
        </p>
      </div>
    </div>
  );
};
