import { useCallback, useEffect, useState } from 'react';
import { analyzeMessageLanguage } from '../config/languages';
import type { LanguageMode } from '../types/chat';

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~|-]{1,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function useSpeechSynthesis(rate = 1.0) {
  const [supported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    setSpeakingMessageId(null);
  }, [supported]);

  const speak = useCallback(
    (messageId: string, rawText: string, fallbackLang: LanguageMode) => {
      if (!supported || !rawText.trim()) return;

      // Clicking the active message toggles playback off
      if (speakingMessageId === messageId) {
        stop();
        return;
      }

      stop();

      const cleanText = stripMarkdownForSpeech(rawText);
      if (!cleanText) return;

      try {
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const analysis = analyzeMessageLanguage(rawText, fallbackLang);
        const targetLang = analysis.bcp47;
        const langPrefix = targetLang.split('-')[0].toLowerCase();
        utterance.lang = targetLang;
        utterance.rate = Math.max(0.6, Math.min(1.6, rate));

        const voices = window.speechSynthesis.getVoices();
        const exact =
          voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
        if (exact) {
          utterance.voice = exact;
        }

        utterance.onend = () => setSpeakingMessageId(null);
        utterance.onerror = () => setSpeakingMessageId(null);

        setSpeakingMessageId(messageId);
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingMessageId(null);
      }
    },
    [rate, speakingMessageId, supported, stop]
  );

  useEffect(() => {
    return () => {
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [supported]);

  return {
    supported,
    speakingMessageId,
    isSpeaking: Boolean(speakingMessageId),
    speak,
    stop,
  };
}
