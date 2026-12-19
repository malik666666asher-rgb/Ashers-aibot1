import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  HardDrive,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  StickyNote,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import type { ChatSession, LanguageMode } from '../types/chat';
import { detectTextDirection, LANGUAGE_LIST, LANGUAGE_PACKS } from '../config/languages';
import { CHAT_FOLDERS } from '../config/prompts';
import { getModelById } from '../config/models';
import type { AuthSession } from '../services/auth';
import { exportChatAsMarkdown } from '../services/storage';
import { downloadChatAsMarkdown } from '../services/export';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
  chats: ChatSession[];
  activeChatId: string | null;
  language: LanguageMode;
  selectedModelId: string | null;
  isModelLoaded: boolean;
  isOnline?: boolean;
  cachedCount?: number;
  bookmarkCount?: number;
  noteCount?: number;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onSetChatFolder: (id: string, folder: string) => void;
  onTogglePinChat: (id: string) => void;
  onClearAllChats: () => void;
  onLanguageChange: (lang: LanguageMode) => void;
  onOpenSettings: (tab?: 'appearance' | 'models' | 'voice' | 'about') => void;
  onOpenWorkspace: (tab?: 'notes' | 'bookmarks' | 'templates' | 'calculator' | 'export') => void;
  authSession: AuthSession | null;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}

function groupChats(chats: ChatSession[]) {
  const pinned = chats.filter((c) => c.pinned);
  const regular = chats.filter((c) => !c.pinned);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const groups: { label: string; items: ChatSession[] }[] = [
    { label: 'Pinned', items: pinned },
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] },
  ];

  for (const chat of regular) {
    if (chat.updatedAt >= startOfToday) groups[1].items.push(chat);
    else if (chat.updatedAt >= startOfYesterday) groups[2].items.push(chat);
    else if (chat.updatedAt >= startOfWeek) groups[3].items.push(chat);
    else groups[4].items.push(chat);
  }

  return groups.filter((g) => g.items.length > 0);
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  collapsed,
  onClose,
  onToggleCollapse,
  chats,
  activeChatId,
  language,
  selectedModelId,
  isModelLoaded,
  isOnline = true,
  cachedCount = 0,
  bookmarkCount = 0,
  noteCount = 0,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onSetChatFolder,
  onTogglePinChat,
  onClearAllChats,
  onLanguageChange,
  onOpenSettings,
  onOpenWorkspace,
  authSession,
  onSwitchAccount,
  onSignOut,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const pack = LANGUAGE_PACKS[language];
  const model = getModelById(selectedModelId);

  const nonEmptyChats = useMemo(
    () => chats.filter((c) => c.messages.length > 0),
    [chats]
  );

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nonEmptyChats
      .filter((c) => (folderFilter === 'All' ? true : (c.folder || 'General') === folderFilter))
      .filter(
        (chat) =>
          !q ||
          chat.title.toLowerCase().includes(q) ||
          chat.messages.some((m) => m.content.toLowerCase().includes(q))
      );
  }, [nonEmptyChats, searchQuery, folderFilter]);

  const groups = useMemo(() => groupChats(filteredChats), [filteredChats]);

  const startRename = (chat: ChatSession) => {
    setEditingId(chat.id);
    setEditingTitle(chat.title);
  };

  const commitRename = () => {
    if (editingId && editingTitle.trim()) {
      onRenameChat(editingId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const handleExport = (chat: ChatSession) => {
    downloadChatAsMarkdown(chat, exportChatAsMarkdown(chat));
  };

  // Collapsed desktop icon rail
  const collapsedRail = (
    <aside className="hidden lg:flex flex-col items-center h-full w-[72px] glass-panel-strong border-y-0 border-l-0 py-3 gap-2.5 shrink-0">
      <button
        type="button"
        onClick={onToggleCollapse}
        title="Expand sidebar"
        aria-label="Expand sidebar"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
      >
        <PanelLeftOpen className="w-5 h-5" />
      </button>

      <div className="my-1">
        <Logo size={32} />
      </div>

      <button
        type="button"
        onClick={onNewChat}
        title={pack.newChat}
        aria-label={pack.newChat}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl btn-neon"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
      </button>

      <div className="flex-1" />

      <button
        type="button"
        onClick={() => onOpenSettings('models')}
        title="Models & Storage"
        aria-label="Models & Storage"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-[var(--theme-accent)] hover:bg-white/[0.08] transition-colors"
      >
        <HardDrive className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => onOpenSettings('appearance')}
        title="Settings"
        aria-label="Settings"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
      >
        <Settings className="w-5 h-5" />
      </button>
    </aside>
  );

  const expandedContent = (
    <aside className="flex flex-col h-full w-[296px] lg:w-[292px] glass-panel-strong border-y-0 border-l-0">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-15 pt-safe shrink-0 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Logo size={30} />
          <div className="min-w-0">
            <div
              className="text-[15px] font-bold tracking-tight gradient-text whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Asher AI Bot
            </div>
            <div className="text-[10px] text-slate-400 leading-none truncate">
              Local Neural Assistant
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
          className="hidden lg:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="px-3 pt-3 pb-2 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="w-full min-h-[44px] px-4 flex items-center justify-center gap-2 rounded-2xl btn-neon text-sm font-semibold"
        >
          <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
          <span className="truncate">{pack.newChat}</span>
        </button>

        <div className="relative flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats…"
            aria-label="Search chat history"
            className="w-full min-h-[40px] pl-9 pr-8 rounded-xl bg-white/[0.05] border border-white/[0.09] focus:border-[var(--theme-accent)]/60 text-xs text-white placeholder:text-slate-400 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 p-1 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Folder filter bar */}
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {['All', ...CHAT_FOLDERS].map((folder) => {
            const active = folderFilter === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => setFolderFilter(folder)}
                className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white'
                }`}
              >
                {folder}
              </button>
            );
          })}
        </div>

        {/* Workspace quick access */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenWorkspace('notes');
              onClose();
            }}
            className="min-h-[34px] px-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[11px] font-medium text-slate-200 transition-colors"
          >
            <StickyNote className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
            <span className="truncate">Notes{noteCount > 0 ? ` (${noteCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenWorkspace('bookmarks');
              onClose();
            }}
            className="min-h-[34px] px-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[11px] font-medium text-slate-200 transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-violet-300 shrink-0" />
            <span className="truncate">Saved{bookmarkCount > 0 ? ` (${bookmarkCount})` : ''}</span>
          </button>
        </div>

        {/* Language switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/[0.07]">
          {LANGUAGE_LIST.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`min-h-[32px] px-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white border border-[rgba(var(--theme-accent-rgb),0.35)]'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {lang.code === 'roman-ur' ? 'Roman' : lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable chat history */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-10 text-center space-y-1">
            <p className="text-xs text-slate-400">
              {searchQuery || folderFilter !== 'All' ? 'No matching conversations' : pack.noHistory}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <h3 className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400/90 flex items-center gap-1.5">
                {group.label === 'Pinned' && <Pin className="w-3 h-3 text-[var(--theme-accent)]" />}
                <span>{group.label}</span>
              </h3>
              <ul className="space-y-1">
                {group.items.map((chat) => {
                  const isActive = chat.id === activeChatId;
                  const titleDir = detectTextDirection(chat.title, 'ltr');
                  const isEditing = editingId === chat.id;

                  return (
                    <li
                      key={chat.id}
                      className={`group rounded-xl transition-colors border ${
                        isActive
                          ? 'bg-[rgba(var(--theme-primary-rgb),0.14)] border-[rgba(var(--theme-accent-rgb),0.32)]'
                          : 'border-transparent hover:bg-white/[0.05]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-1.5 p-1.5">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-black/50 border border-[var(--theme-accent)]/60 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={commitRename}
                              aria-label="Save chat title"
                              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg bg-[rgba(var(--theme-primary-rgb),0.2)] text-cyan-200"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <select
                            value={chat.folder || 'General'}
                            onChange={(e) => onSetChatFolder(chat.id, e.target.value)}
                            aria-label="Chat folder"
                            className="w-full px-2 py-1 rounded-lg bg-black/50 border border-white/[0.12] text-[11px] text-slate-200 focus:outline-none"
                          >
                            {CHAT_FOLDERS.map((f) => (
                              <option key={f} value={f} className="bg-slate-900 text-white">
                                Folder: {f}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChat(chat.id);
                              onClose();
                            }}
                            className="flex-1 min-w-0 min-h-[42px] pl-2.5 pr-1 flex items-center gap-2 text-left text-[13px]"
                          >
                            <MessageSquare
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive ? 'text-[var(--theme-accent)]' : 'text-slate-500'
                              }`}
                            />
                            <span
                              dir={titleDir}
                              className={`truncate flex-1 ${
                                isActive ? 'text-white font-medium' : 'text-slate-300'
                              }`}
                            >
                              {chat.title}
                            </span>
                          </button>

                          <div className="flex items-center pr-1 shrink-0 lg:opacity-0 lg:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => onTogglePinChat(chat.id)}
                              title={chat.pinned ? 'Unpin' : 'Pin'}
                              aria-label={chat.pinned ? 'Unpin chat' : 'Pin chat'}
                              className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-[var(--theme-accent)] hover:bg-white/[0.08]"
                            >
                              {chat.pinned ? (
                                <PinOff className="w-3.5 h-3.5" />
                              ) : (
                                <Pin className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startRename(chat)}
                              title="Rename or move folder"
                              aria-label="Rename chat"
                              className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExport(chat)}
                              title="Export Markdown"
                              aria-label="Export chat"
                              className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteChat(chat.id)}
                              title="Delete"
                              aria-label="Delete chat"
                              className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>

      {/* Footer dock */}
      <div className="p-3 border-t border-white/[0.08] space-y-2 pb-safe shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSettings('models');
            onClose();
          }}
          className="w-full min-h-[48px] px-3 flex items-center justify-between gap-2 rounded-2xl glass-card glass-card-interactive text-left"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {model ? `${model.modeName} Mode` : 'Choose Local Mode'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {model
                ? isModelLoaded
                  ? `${model.name} · Active`
                  : `${model.name} · ${cachedCount}/4 offline`
                : `No API key · ${cachedCount}/4 offline · ${isOnline ? 'Online' : 'Offline'}`}
            </div>
          </div>
          <HardDrive className="w-4 h-4 text-[var(--theme-accent)] shrink-0" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenSettings('appearance');
              onClose();
            }}
            className="flex-1 min-h-[42px] px-3 flex items-center justify-center gap-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.09] text-xs font-medium text-slate-200 transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>Studio &amp; Settings</span>
          </button>
          {nonEmptyChats.length > 0 && (
            <button
              type="button"
              onClick={onClearAllChats}
              title="Clear all chats"
              aria-label="Clear all chats"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white/[0.05] hover:bg-rose-500/20 border border-white/[0.08] text-slate-400 hover:text-rose-300 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Profile / Sign-out bar */}
        {authSession && (
          <div className="px-2.5 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchAccount();
              }}
              className="flex items-center gap-2 min-w-0 flex-1 text-left"
              title={authSession.mode === 'google' ? 'Switch Google account' : 'Sign in with Google'}
            >
              {authSession.mode === 'google' && authSession.picture ? (
                <img
                  src={authSession.picture}
                  alt={authSession.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full border border-white/20 object-cover shrink-0"
                />
              ) : (
                <div className="h-7 w-7 rounded-full bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.28)] flex items-center justify-center text-[var(--theme-accent)] shrink-0">
                  <UserRound className="w-3.5 h-3.5" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white truncate">
                  {authSession.mode === 'google' ? authSession.name : 'Guest'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {authSession.mode === 'google' ? 'Switch account' : 'Sign in with Google'}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              title="Log out"
              aria-label="Log out"
              className="h-8 w-8 shrink-0 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <PWAInstallButton />
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <div className="hidden lg:flex h-full shrink-0 relative z-20">
        {collapsed ? collapsedRail : expandedContent}
      </div>

      {/* Mobile slide-over glass drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{expandedContent}</div>
        </div>
      )}
    </>
  );
};
