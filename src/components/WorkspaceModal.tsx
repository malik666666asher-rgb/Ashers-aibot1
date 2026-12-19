import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Pin,
  Plus,
  Printer,
  Search,
  Share2,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookmarkedAnswer,
  CalcHistoryEntry,
  ChatSession,
  NoteItem,
  PromptTemplate,
} from '../types/chat';
import { DEFAULT_NOTE_FOLDERS } from '../config/prompts';
import { evaluateExpression } from '../services/calculator';
import {
  downloadChatAsMarkdown,
  downloadChatAsTxt,
  downloadNoteAsMarkdown,
  downloadNoteAsTxt,
  downloadPrintableHtmlForPdf,
  printChatToPdf,
} from '../services/export';
import { createId, exportChatAsMarkdown } from '../services/storage';

export type WorkspaceTab = 'notes' | 'bookmarks' | 'templates' | 'calculator' | 'export';

interface WorkspaceModalProps {
  open: boolean;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onClose: () => void;
  notes: NoteItem[];
  noteFolders: string[];
  onSaveNotes: (notes: NoteItem[]) => void;
  onAddNoteFolder: (folder: string) => void;
  bookmarks: BookmarkedAnswer[];
  onRemoveBookmark: (id: string) => void;
  onJumpToChat: (chatId: string) => void;
  templates: PromptTemplate[];
  onSaveCustomTemplates: (customTemplates: PromptTemplate[]) => void;
  onUsePrompt: (prompt: string) => void;
  calcHistory: CalcHistoryEntry[];
  onSaveCalcHistory: (entries: CalcHistoryEntry[]) => void;
  activeChat: ChatSession | null;
}

const TABS: { id: WorkspaceTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'bookmarks', label: 'Saved', icon: Bookmark },
  { id: 'templates', label: 'Prompts', icon: BookOpen },
  { id: 'calculator', label: 'Calc', icon: Calculator },
  { id: 'export', label: 'Export', icon: Download },
];

const CALC_BUTTONS = [
  'C', '(', ')', '÷',
  '7', '8', '9', '×',
  '4', '5', '6', '−',
  '1', '2', '3', '+',
  '0', '.', '^', '=',
];

const SCI_BUTTONS = ['sqrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'π', 'e'];

export const WorkspaceModal: React.FC<WorkspaceModalProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  notes,
  noteFolders,
  onSaveNotes,
  onAddNoteFolder,
  bookmarks,
  onRemoveBookmark,
  onJumpToChat,
  templates,
  onSaveCustomTemplates,
  onUsePrompt,
  calcHistory,
  onSaveCalcHistory,
  activeChat,
}) => {
  // Notes state
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [noteQuery, setNoteQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);

  // Bookmarks state
  const [bookmarkQuery, setBookmarkQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Prompt templates state
  const [tplCategory, setTplCategory] = useState<string>('All');
  const [tplQuery, setTplQuery] = useState('');
  const [creatingTpl, setCreatingTpl] = useState(false);
  const [tplTitle, setTplTitle] = useState('');
  const [tplPrompt, setTplPrompt] = useState('');

  // Calculator state
  const [expr, setExpr] = useState('');
  const [calcOutput, setCalcOutput] = useState<string>('0');
  const [calcError, setCalcError] = useState<string | null>(null);
  const [showSci, setShowSci] = useState(false);
  const [memoryVal, setMemoryVal] = useState<number>(0);

  // Export status
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const allNoteFolders = useMemo(
    () => Array.from(new Set([...DEFAULT_NOTE_FOLDERS, ...noteFolders])),
    [noteFolders]
  );

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => (Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))) || b.updatedAt - a.updatedAt)
      .filter((n) => (selectedFolder === 'All' ? true : n.folder === selectedFolder))
      .filter((n) =>
        !q
          ? true
          : n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      );
  }, [notes, selectedFolder, noteQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId]
  );

  const filteredBookmarks = useMemo(() => {
    const q = bookmarkQuery.trim().toLowerCase();
    if (!q) return bookmarks;
    return bookmarks.filter(
      (b) =>
        b.content.toLowerCase().includes(q) ||
        b.chatTitle.toLowerCase().includes(q)
    );
  }, [bookmarks, bookmarkQuery]);

  const templateCategories = useMemo(
    () => ['All', ...Array.from(new Set(templates.map((t) => t.category)))],
    [templates]
  );

  const filteredTemplates = useMemo(() => {
    const q = tplQuery.trim().toLowerCase();
    return templates
      .filter((t) => (tplCategory === 'All' ? true : t.category === tplCategory))
      .filter((t) =>
        !q
          ? true
          : t.title.toLowerCase().includes(q) || t.prompt.toLowerCase().includes(q)
      );
  }, [templates, tplCategory, tplQuery]);

  if (!open) return null;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore
      }
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  // Note helpers
  const createNote = () => {
    const now = Date.now();
    const note: NoteItem = {
      id: createId('note'),
      title: 'Untitled note',
      content: '',
      folder: selectedFolder === 'All' ? 'General' : selectedFolder,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveNotes([note, ...notes]);
    setActiveNoteId(note.id);
  };

  const updateNote = (id: string, patch: Partial<NoteItem>) => {
    onSaveNotes(
      notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n))
    );
  };

  const deleteNote = (id: string) => {
    onSaveNotes(notes.filter((n) => n.id !== id));
    if (activeNoteId === id) setActiveNoteId(null);
  };

  const handleCreateFolder = () => {
    const clean = newFolderName.trim().slice(0, 24);
    if (clean) {
      onAddNoteFolder(clean);
      setSelectedFolder(clean);
    }
    setNewFolderName('');
    setShowFolderInput(false);
  };

  // Custom prompt helper
  const handleCreateTemplate = () => {
    if (!tplTitle.trim() || !tplPrompt.trim()) return;
    const custom: PromptTemplate = {
      id: createId('tpl'),
      title: tplTitle.trim().slice(0, 52),
      category: 'Custom',
      prompt: tplPrompt.trim(),
      isCustom: true,
    };
    const nextCustoms = [custom, ...templates.filter((t) => t.isCustom)];
    onSaveCustomTemplates(nextCustoms);
    setTplTitle('');
    setTplPrompt('');
    setCreatingTpl(false);
  };

  const handleDeleteTemplate = (id: string) => {
    onSaveCustomTemplates(templates.filter((t) => t.isCustom && t.id !== id));
  };

  // Calculator handlers
  const handleCalcEvaluate = () => {
    const res = evaluateExpression(expr);
    if (res.ok) {
      setCalcOutput(res.formatted);
      setCalcError(null);
      const entry: CalcHistoryEntry = {
        id: createId('calc'),
        expression: expr.trim(),
        result: res.formatted,
        createdAt: Date.now(),
      };
      onSaveCalcHistory([entry, ...calcHistory].slice(0, 20));
    } else {
      setCalcError(res.error);
    }
  };

  const handleCalcBtn = (label: string) => {
    setCalcError(null);
    if (label === 'C') {
      setExpr('');
      setCalcOutput('0');
      return;
    }
    if (label === '=') {
      handleCalcEvaluate();
      return;
    }
    setExpr((prev) => prev + label);
  };

  const showNotice = (msg: string) => {
    setExportStatus(msg);
    window.setTimeout(() => setExportStatus(null), 2600);
  };

  const handleShareChat = async () => {
    if (!activeChat) return;
    const text = exportChatAsMarkdown(activeChat);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: activeChat.title, text });
        showNotice('Shared conversation.');
      } else {
        await copyText('share-chat', text);
        showNotice('Copied conversation to clipboard.');
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-black/72 backdrop-blur-md sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Offline Workspace"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl glass-panel-strong overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-11 h-1.5 rounded-full bg-white/[0.18]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2
              className="text-base sm:text-lg font-bold gradient-text"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Offline Workspace
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Notes, bookmarks, prompts, calculator &amp; exports — works offline with zero API keys
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workspace"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/[0.07]">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-black/35 border border-white/[0.07]">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`min-h-[40px] px-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white border border-[rgba(var(--theme-accent-rgb),0.38)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 pb-safe">
          {activeTab === 'notes' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 min-h-[380px]">
              {/* Note list */}
              <div className="md:col-span-2 flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={createNote}
                    className="flex-1 min-h-[40px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl btn-neon text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Note</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFolderInput((v) => !v)}
                    title="New folder"
                    aria-label="New folder"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200"
                  >
                    <FolderPlus className="w-4 h-4" />
                  </button>
                </div>

                {showFolderInput && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                      placeholder="Folder name…"
                      className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-lg bg-black/40 border border-white/[0.14] text-xs text-white focus:outline-none focus:border-[var(--theme-accent)]/60"
                    />
                    <button
                      type="button"
                      onClick={handleCreateFolder}
                      className="min-h-[36px] px-3 rounded-lg bg-cyan-400/20 text-cyan-200 text-xs font-medium"
                    >
                      Add
                    </button>
                  </div>
                )}

                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="search"
                    value={noteQuery}
                    onChange={(e) => setNoteQuery(e.target.value)}
                    placeholder="Search notes…"
                    className="w-full min-h-[36px] pl-8 pr-3 rounded-xl bg-white/[0.05] border border-white/[0.09] text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--theme-accent)]/60"
                  />
                </div>

                <div className="flex gap-1 overflow-x-auto pb-1">
                  {['All', ...allNoteFolders].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSelectedFolder(f)}
                      className={`px-2.5 min-h-[30px] rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selectedFolder === f
                          ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                          : 'bg-white/[0.04] text-slate-400 hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                  {filteredNotes.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">
                      No notes here yet. Tap &ldquo;New Note&rdquo; to create one.
                    </p>
                  ) : (
                    filteredNotes.map((note) => {
                      const selected = note.id === activeNoteId;
                      return (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => setActiveNoteId(note.id)}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                            selected
                              ? 'bg-[rgba(var(--theme-primary-rgb),0.16)] border-[rgba(var(--theme-accent-rgb),0.4)]'
                              : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {note.title || 'Untitled note'}
                            </span>
                            {note.pinned && <Pin className="w-3 h-3 text-[var(--theme-accent)] shrink-0" />}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {note.folder} · {new Date(note.updatedAt).toLocaleDateString()}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Note editor */}
              <div className="md:col-span-3 glass-card rounded-2xl p-3.5 flex flex-col gap-2.5">
                {activeNote ? (
                  <>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={activeNote.title}
                        onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                        placeholder="Note title"
                        className="flex-1 min-w-0 bg-transparent text-sm font-bold text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                        title={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                        aria-label="Pin note"
                        className={`h-8 w-8 flex items-center justify-center rounded-lg hover:bg-white/[0.08] ${
                          activeNote.pinned ? 'text-[var(--theme-accent)]' : 'text-slate-400'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadNoteAsMarkdown(activeNote)}
                        title="Download Markdown"
                        aria-label="Export note as Markdown"
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.08]"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadNoteAsTxt(activeNote)}
                        title="Download TXT"
                        aria-label="Export note as TXT"
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.08]"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNote(activeNote.id)}
                        title="Delete note"
                        aria-label="Delete note"
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400 pb-2 border-b border-white/[0.07]">
                      <Folder className="w-3.5 h-3.5" />
                      <select
                        value={activeNote.folder}
                        onChange={(e) => updateNote(activeNote.id, { folder: e.target.value })}
                        className="bg-black/40 border border-white/[0.1] rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none"
                      >
                        {allNoteFolders.map((f) => (
                          <option key={f} value={f} className="bg-slate-900 text-white">
                            {f}
                          </option>
                        ))}
                      </select>
                      <span className="ml-auto text-[11px] tabular-nums">
                        Saved offline in IndexedDB
                      </span>
                    </div>

                    <textarea
                      value={activeNote.content}
                      onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                      placeholder="Write your note here… stored privately in your browser."
                      className="flex-1 min-h-[210px] w-full bg-transparent text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none"
                    />
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-slate-400 space-y-2">
                    <StickyNote className="w-8 h-8 opacity-50" />
                    <p className="text-xs">Select a note or create a new one.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'bookmarks' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="search"
                  value={bookmarkQuery}
                  onChange={(e) => setBookmarkQuery(e.target.value)}
                  placeholder="Search saved answers…"
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white/[0.05] border border-white/[0.09] text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--theme-accent)]/60"
                />
              </div>

              {filteredBookmarks.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs space-y-1.5">
                  <Bookmark className="w-7 h-7 mx-auto opacity-45" />
                  <p>No bookmarked answers yet.</p>
                  <p className="text-[11px] text-slate-500">
                    Tap the Save button on any AI reply to keep it here for offline access.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredBookmarks.map((bm) => (
                    <div key={bm.id} className="glass-card rounded-2xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="truncate font-medium text-slate-200">
                          {bm.chatTitle}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {new Date(bm.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap line-clamp-5">
                        {bm.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => void copyText(bm.id, bm.content)}
                          className="min-h-[32px] px-2.5 inline-flex items-center gap-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-200"
                        >
                          {copiedId === bm.id ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === bm.id ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToChat(bm.chatId);
                            onClose();
                          }}
                          className="min-h-[32px] px-2.5 inline-flex items-center gap-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-[var(--theme-accent)]"
                        >
                          <ArrowRight className="w-3 h-3" />
                          <span>Open chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveBookmark(bm.id)}
                          aria-label="Remove bookmark"
                          className="ml-auto min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="search"
                    value={tplQuery}
                    onChange={(e) => setTplQuery(e.target.value)}
                    placeholder="Search prompt templates…"
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white/[0.05] border border-white/[0.09] text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--theme-accent)]/60"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCreatingTpl((v) => !v)}
                  className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-xl btn-neon text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>New</span>
                </button>
              </div>

              {creatingTpl && (
                <div className="glass-card rounded-2xl p-3.5 space-y-2.5">
                  <input
                    type="text"
                    value={tplTitle}
                    onChange={(e) => setTplTitle(e.target.value)}
                    placeholder="Template title"
                    className="w-full min-h-[38px] px-3 rounded-xl bg-black/40 border border-white/[0.12] text-xs text-white focus:outline-none focus:border-[var(--theme-accent)]/60"
                  />
                  <textarea
                    value={tplPrompt}
                    onChange={(e) => setTplPrompt(e.target.value)}
                    rows={3}
                    placeholder="Enter your reusable prompt text…"
                    className="w-full p-3 rounded-xl bg-black/40 border border-white/[0.12] text-xs text-white resize-none focus:outline-none focus:border-[var(--theme-accent)]/60"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingTpl(false)}
                      className="min-h-[34px] px-3 rounded-lg bg-white/[0.06] text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateTemplate}
                      className="min-h-[34px] px-3.5 rounded-lg btn-neon text-xs font-semibold"
                    >
                      Save template
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {templateCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTplCategory(cat)}
                    className={`min-h-[32px] px-3 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      tplCategory === cat
                        ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-white'
                        : 'bg-white/[0.04] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="glass-card rounded-2xl p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {tpl.title}
                        </div>
                        <div className="text-[11px] text-slate-400">{tpl.category}</div>
                      </div>
                      {tpl.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          aria-label="Delete custom template"
                          className="p-1 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-300/90 leading-relaxed line-clamp-3 flex-1">
                      {tpl.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onUsePrompt(tpl.prompt);
                        onClose();
                      }}
                      className="min-h-[34px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.1] text-xs font-medium text-[var(--theme-accent)] transition-colors"
                    >
                      Use in Chat
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'calculator' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-3 glass-card rounded-2xl p-4 space-y-3">
                <div className="rounded-2xl bg-black/45 border border-white/[0.1] p-3.5 text-right space-y-1">
                  <input
                    type="text"
                    value={expr}
                    onChange={(e) => {
                      setExpr(e.target.value);
                      setCalcError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCalcEvaluate();
                    }}
                    placeholder="Type e.g. (12 + 8) * 3"
                    aria-label="Calculator expression"
                    className="w-full bg-transparent text-right text-sm font-mono text-slate-300 placeholder:text-slate-600 focus:outline-none"
                  />
                  <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white truncate">
                    {calcOutput}
                  </div>
                  {calcError && (
                    <div className="text-[11px] text-rose-300 text-right">{calcError}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setMemoryVal(Number(calcOutput) || 0)}
                      className="px-2 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300"
                    >
                      M+
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpr((prev) => prev + String(memoryVal))}
                      className="px-2 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300"
                    >
                      MR
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemoryVal(0)}
                      className="px-2 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300"
                    >
                      MC
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowSci((s) => !s)}
                      className="px-2.5 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[var(--theme-accent)] font-medium"
                    >
                      {showSci ? 'Hide Sci' : 'Scientific'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText('calc-res', calcOutput)}
                      className="px-2.5 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 inline-flex items-center gap-1"
                    >
                      {copiedId === 'calc-res' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUsePrompt(`${expr ? `${expr} = ` : ''}${calcOutput}`);
                        onClose();
                      }}
                      className="px-2.5 min-h-[28px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200"
                    >
                      Send
                    </button>
                  </div>
                </div>

                {showSci && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {SCI_BUTTONS.map((btn) => (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => handleCalcBtn(btn)}
                        className="min-h-[38px] rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] font-mono text-xs text-cyan-200 transition-colors"
                      >
                        {btn}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-4 gap-2">
                  {CALC_BUTTONS.map((btn) => {
                    const isEq = btn === '=';
                    const isOp = ['÷', '×', '−', '+'].includes(btn);
                    return (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => handleCalcBtn(btn)}
                        className={`min-h-[46px] rounded-xl font-mono text-sm font-semibold transition-all active:scale-95 ${
                          isEq
                            ? 'btn-neon'
                            : isOp
                              ? 'bg-[rgba(var(--theme-primary-rgb),0.18)] border border-[rgba(var(--theme-accent-rgb),0.28)] text-white hover:bg-[rgba(var(--theme-primary-rgb),0.28)]'
                              : btn === 'C'
                                ? 'bg-rose-500/18 border border-rose-400/25 text-rose-200 hover:bg-rose-500/28'
                                : 'bg-white/[0.06] border border-white/[0.08] text-slate-100 hover:bg-white/[0.12]'
                        }`}
                      >
                        {btn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-2 glass-card rounded-2xl p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">History</span>
                  {calcHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onSaveCalcHistory([])}
                      className="text-[11px] text-slate-400 hover:text-rose-300"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                  {calcHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">
                      Calculations saved locally here.
                    </p>
                  ) : (
                    calcHistory.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setExpr(h.expression);
                          setCalcOutput(h.result);
                        }}
                        className="w-full text-right p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] transition-colors"
                      >
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          {h.expression}
                        </div>
                        <div className="text-sm font-mono font-semibold text-white tabular-nums">
                          = {h.result}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4">
              {!activeChat || activeChat.messages.length === 0 ? (
                <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-xs space-y-1.5">
                  <FileText className="w-8 h-8 mx-auto opacity-45" />
                  <p>Open a conversation with messages to export or share it.</p>
                </div>
              ) : (
                <>
                  <div className="glass-card rounded-2xl p-4 space-y-1">
                    <div className="text-sm font-bold text-white truncate">
                      {activeChat.title}
                    </div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      {activeChat.messages.length} messages · Folder: {activeChat.folder || 'General'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        downloadChatAsTxt(activeChat);
                        showNotice('Downloaded TXT file.');
                      }}
                      className="glass-card glass-card-interactive rounded-2xl p-4 text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-cyan-400/15 text-cyan-200">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Export TXT</div>
                        <div className="text-xs text-slate-400">Clean plain text transcript</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        downloadChatAsMarkdown(activeChat, exportChatAsMarkdown(activeChat));
                        showNotice('Downloaded Markdown file.');
                      }}
                      className="glass-card glass-card-interactive rounded-2xl p-4 text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-violet-400/15 text-violet-200">
                        <Download className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Export Markdown</div>
                        <div className="text-xs text-slate-400">Preserves code blocks &amp; formatting</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        printChatToPdf();
                        showNotice('Opened print view — choose "Save as PDF".');
                      }}
                      className="glass-card glass-card-interactive rounded-2xl p-4 text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-emerald-400/15 text-emerald-200">
                        <Printer className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Export PDF / Print</div>
                        <div className="text-xs text-slate-400">Native browser PDF with Urdu RTL</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        downloadPrintableHtmlForPdf(activeChat);
                        showNotice('Downloaded printable HTML snapshot.');
                      }}
                      className="glass-card glass-card-interactive rounded-2xl p-4 text-left flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-xl bg-amber-400/15 text-amber-200">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Printable HTML</div>
                        <div className="text-xs text-slate-400">Open offline &amp; print anytime</div>
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleShareChat()}
                    className="w-full min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-2xl btn-neon text-xs font-semibold"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share Conversation</span>
                  </button>

                  {exportStatus && (
                    <div className="text-center text-xs text-emerald-300 font-medium">
                      {exportStatus}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
