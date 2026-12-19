import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: { keys: string; desc: string }[] = [
  { keys: 'Ctrl / ⌘ + K', desc: 'Start a new conversation' },
  { keys: 'Ctrl / ⌘ + Shift + N', desc: 'Open Notes & Folders' },
  { keys: 'Ctrl / ⌘ + Shift + C', desc: 'Open built-in Calculator' },
  { keys: 'Ctrl / ⌘ + Shift + P', desc: 'Open Prompt Template Library' },
  { keys: 'Ctrl / ⌘ + Shift + B', desc: 'Open Theme & Background Studio' },
  { keys: 'Ctrl / ⌘ + Shift + →', desc: 'Next 3D glass background' },
  { keys: 'Ctrl / ⌘ + Shift + ←', desc: 'Previous 3D glass background' },
  { keys: 'Ctrl / ⌘ + /', desc: 'Show keyboard shortcuts' },
  { keys: 'Enter', desc: 'Send message (Shift + Enter for new line)' },
  { keys: 'Esc', desc: 'Close active panel or stop voice' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/72 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl glass-panel-strong overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--theme-accent)]" />
            <h2
              className="text-base font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-2.5 max-h-[70dvh] overflow-y-auto">
          {SHORTCUTS.map((s) => (
            <div
              key={s.keys}
              className="flex items-center justify-between gap-3 py-1.5 border-b border-white/[0.06] last:border-b-0"
            >
              <span className="text-xs text-slate-300">{s.desc}</span>
              <kbd className="px-2 py-1 rounded-lg bg-white/[0.07] border border-white/[0.12] font-mono text-[11px] text-cyan-200 whitespace-nowrap shrink-0">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
