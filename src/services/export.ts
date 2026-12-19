import type { ChatSession, NoteItem } from '../types/chat';

function safeSlug(title: string): string {
  return (
    title
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'asher-export'
  );
}

export function triggerBlobDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatChatAsPlainText(chat: ChatSession): string {
  const lines: string[] = [
    chat.title,
    `Exported from Asher AI Bot · ${new Date().toLocaleString()}`,
    `Folder: ${chat.folder || 'General'}`,
    '='.repeat(48),
    '',
  ];
  for (const m of chat.messages) {
    const speaker = m.role === 'user' ? 'YOU' : 'ASHER AI BOT';
    const time = new Date(m.createdAt).toLocaleString();
    lines.push(`[${speaker} · ${time}]`);
    if (m.attachments && m.attachments.length > 0) {
      lines.push(`(Attached images: ${m.attachments.map((a) => a.name).join(', ')})`);
    }
    lines.push(m.content || (m.error ? `Error: ${m.error}` : '(No response)'));
    lines.push('');
    lines.push('-'.repeat(40));
    lines.push('');
  }
  return lines.join('\n');
}

export function downloadChatAsTxt(chat: ChatSession): void {
  triggerBlobDownload(
    formatChatAsPlainText(chat),
    `${safeSlug(chat.title)}.txt`,
    'text/plain;charset=utf-8'
  );
}

export function downloadChatAsMarkdown(chat: ChatSession, mdContent: string): void {
  triggerBlobDownload(
    mdContent,
    `${safeSlug(chat.title)}.md`,
    'text/markdown;charset=utf-8'
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Exports a clean printable HTML snapshot suitable for opening locally or
 * saving as PDF in any browser without popups (window.open).
 */
export function buildPrintableChatHtml(chat: ChatSession): string {
  const itemsHtml = chat.messages
    .map((m) => {
      const speaker = m.role === 'user' ? 'You' : 'Asher AI Bot';
      const time = new Date(m.createdAt).toLocaleString();
      const body = escapeHtml(m.content || (m.error ? `Error: ${m.error}` : 'No response'));
      return `
        <article class="msg ${m.role}">
          <div class="meta"><strong>${speaker}</strong> · ${escapeHtml(time)}</div>
          <div class="body">${body}</div>
        </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(chat.title)} — Asher AI Bot</title>
<style>
  body { font-family: system-ui, "Noto Naskh Arabic", sans-serif; color: #0f172a; max-width: 780px; margin: 32px auto; padding: 0 20px; line-height: 1.65; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sub { color: #475569; font-size: 12px; margin-bottom: 24px; border-bottom: 1px solid #cbd5e1; padding-bottom: 12px; }
  .msg { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; page-break-inside: avoid; }
  .msg.user { background: #eff6ff; border-color: #bfdbfe; }
  .msg.assistant { background: #f8fafc; }
  .meta { font-size: 12px; color: #334155; margin-bottom: 6px; }
  .body { white-space: pre-wrap; word-wrap: break-word; font-size: 14px; }
  @media print { body { margin: 12px auto; } }
</style>
</head>
<body>
  <h1>${escapeHtml(chat.title)}</h1>
  <div class="sub">Exported from Asher AI Bot · ${escapeHtml(new Date().toLocaleString())} · Folder: ${escapeHtml(chat.folder || 'General')}</div>
  ${itemsHtml}
</body>
</html>`;
}

export function downloadPrintableHtmlForPdf(chat: ChatSession): void {
  triggerBlobDownload(
    buildPrintableChatHtml(chat),
    `${safeSlug(chat.title)}-print.html`,
    'text/html;charset=utf-8'
  );
}

/**
 * Triggers native browser Print -> Save as PDF using an in-page hidden printable area
 * (no window.open popups, preserves Urdu RTL & crisp vector typography).
 */
export function printChatToPdf(): void {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
}

export function downloadNoteAsMarkdown(note: NoteItem): void {
  const md = `# ${note.title}\nFolder: ${note.folder} · Updated: ${new Date(note.updatedAt).toLocaleString()}\n\n---\n\n${note.content}\n`;
  triggerBlobDownload(md, `${safeSlug(note.title)}.md`, 'text/markdown;charset=utf-8');
}

export function downloadNoteAsTxt(note: NoteItem): void {
  const txt = `${note.title}\nFolder: ${note.folder} · Updated: ${new Date(note.updatedAt).toLocaleString()}\n${'='.repeat(40)}\n\n${note.content}\n`;
  triggerBlobDownload(txt, `${safeSlug(note.title)}.txt`, 'text/plain;charset=utf-8');
}

export function getExtensionForLanguage(lang?: string): string {
  const map: Record<string, string> = {
    javascript: 'js', js: 'js', jsx: 'jsx',
    typescript: 'ts', ts: 'ts', tsx: 'tsx',
    python: 'py', py: 'py',
    html: 'html', htm: 'html',
    css: 'css', scss: 'scss',
    json: 'json',
    bash: 'sh', sh: 'sh', shell: 'sh',
    sql: 'sql',
    java: 'java',
    cpp: 'cpp', c: 'c',
    go: 'go', rust: 'rs', rs: 'rs',
    php: 'php',
    markdown: 'md', md: 'md',
    yaml: 'yml', yml: 'yml',
    xml: 'xml',
  };
  return (lang && map[lang.toLowerCase()]) || 'txt';
}
