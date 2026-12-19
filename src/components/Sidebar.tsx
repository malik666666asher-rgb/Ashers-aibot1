import React from 'react';
import {
  MessageSquare,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatSession, LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_LIST, LANGUAGE_PACKS } from '../config/languages';
import { getModelById } from '../config/models';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  chats: ChatSession[];
  activeChatId: string | null;
  language: LanguageMode;
  selectedModelId: string;
  isModelLoaded: boolean;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onClearAllChats: () => void;
  onLanguageChange: (lang: LanguageMode) => void;
  onOpenModels: () => void;
}

function groupChatsByDate(chats: ChatSession[]) {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const groups: { label: string; items: ChatSession[] }[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] },
  ];

  for (const chat of chats) {
    if (chat.updatedAt >= startOfToday) {
      groups[0].items.push(chat);
    } else if (chat.updatedAt >= startOfYesterday) {
      groups[1].items.push(chat);
    } else if (chat.updatedAt >= startOfWeek) {
      groups[2].items.push(chat);
    } else {
      groups[3].items.push(chat);
    }
  }

  return groups.filter((g) => g.items.length > 0);
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  onClose,
  chats,
  activeChatId,
  language,
  selectedModelId,
  isModelLoaded,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearAllChats,
  onLanguageChange,
  onOpenModels,
}) => {
  const pack = LANGUAGE_PACKS[language];
  const model = getModelById(selectedModelId);
  const nonEmptyChats = chats.filter((c) => c.messages.length > 0);
  const groups = groupChatsByDate(nonEmptyChats);

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[280px] lg:w-[272px] bg-[#101318] border-r border-white/[0.07]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-14 pt-safe shrink-0 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Logo size={28} />
          <span
            className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Asher AI Bot
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* New Chat button */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="w-full min-h-[44px] px-3.5 flex items-center gap-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-sm font-medium text-white transition-colors"
        >
          <Plus className="w-4 h-4 text-[#34D399] shrink-0" />
          <span className="truncate">{pack.newChat}</span>
        </button>
      </div>

      {/* Language quick switch */}
      <div className="px-3 pb-2 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0D10] border border-white/[0.05]">
          {LANGUAGE_LIST.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`min-h-[34px] px-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1A1E25] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {lang.code === 'roman-ur' ? 'Roman' : lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat history */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-zinc-500">
            {pack.noHistory}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <h3 className="px-2.5 mb-1 text-[11px] font-medium text-zinc-500">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((chat) => {
                  const isActive = chat.id === activeChatId;
                  const titleDir = detectTextDirection(chat.title, 'ltr');
                  return (
                    <li key={chat.id} className="group relative flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChat(chat.id);
                          onClose();
                        }}
                        className={`w-full min-h-[42px] pl-2.5 pr-10 flex items-center gap-2.5 rounded-xl text-left text-[13px] transition-colors ${
                          isActive
                            ? 'bg-white/[0.09] text-white font-medium'
                            : 'text-zinc-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                        <span dir={titleDir} className="truncate flex-1">
                          {chat.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(chat.id);
                        }}
                        aria-label={`Delete chat ${chat.title}`}
                        className="absolute right-1 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>

      {/* Footer actions */}
      <div className="p-3 border-t border-white/[0.06] space-y-2 pb-safe shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenModels();
            onClose();
          }}
          className="w-full min-h-[44px] px-3 flex items-center justify-between gap-2 rounded-xl bg-[#161920] hover:bg-[#1C2029] border border-white/[0.07] text-left transition-colors"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {model.name}
            </div>
            <div className="text-[11px] text-zinc-400 truncate">
              {isModelLoaded ? 'Loaded on device' : 'Local model · Tap to manage'}
            </div>
          </div>
          <SlidersHorizontal className="w-4 h-4 text-zinc-400 shrink-0" />
        </button>

        <PWAInstallButton />

        {nonEmptyChats.length > 0 && (
          <button
            type="button"
            onClick={onClearAllChats}
            className="w-full min-h-[36px] px-3 flex items-center justify-center gap-1.5 rounded-lg text-xs text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear local history</span>
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
