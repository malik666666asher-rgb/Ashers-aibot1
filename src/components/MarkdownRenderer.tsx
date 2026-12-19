import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy, Download, Hash, Terminal, WrapText } from 'lucide-react';
import { getExtensionForLanguage, triggerBlobDownload } from '../services/export';

interface CodeBlockProps {
  language?: string;
  codeText: string;
  children: React.ReactNode;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, codeText, children }) => {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [showLines, setShowLines] = useState(false);
  const lines = codeText ? codeText.split('\n') : [''];
  const lineCount = lines.length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = codeText;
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

  const handleDownloadCode = () => {
    const ext = getExtensionForLanguage(language);
    triggerBlobDownload(codeText, `snippet.${ext}`, 'text/plain;charset=utf-8');
  };

  return (
    <div
      dir="ltr"
      className="my-3.5 rounded-2xl overflow-hidden border border-white/[0.12] bg-[#060a19]/90 shadow-lg shadow-black/40"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white/[0.04] border-b border-white/[0.08] text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
          <span className="font-mono font-medium text-cyan-200 truncate">
            {language || 'code'}
          </span>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
            · {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowLines((v) => !v)}
            title="Toggle line numbers"
            aria-label="Toggle line numbers"
            className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition-colors ${
              showLines
                ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-cyan-200'
                : 'bg-white/[0.04] hover:bg-white/[0.12] text-slate-300'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setWrap((v) => !v)}
            title="Toggle word wrap"
            aria-label="Toggle word wrap"
            className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition-colors ${
              wrap
                ? 'bg-[rgba(var(--theme-primary-rgb),0.22)] text-cyan-200'
                : 'bg-white/[0.04] hover:bg-white/[0.12] text-slate-300'
            }`}
          >
            <WrapText className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            title="Download snippet"
            aria-label="Download code snippet"
            className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg bg-white/[0.04] hover:bg-white/[0.12] text-slate-300 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex overflow-x-auto">
        {showLines && (
          <div
            aria-hidden="true"
            className="select-none py-4 pl-3 pr-2.5 text-right font-mono text-[12px] leading-relaxed text-slate-500/80 border-r border-white/[0.06] shrink-0 tabular-nums"
          >
            {lines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
        )}
        <pre
          className={`flex-1 p-4 text-[13px] leading-relaxed font-mono overflow-x-auto ${
            wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
          }`}
        >
          {children}
        </pre>
      </div>
    </div>
  );
};

function extractPlainText(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

interface MarkdownRendererProps {
  content: string;
  streaming?: boolean;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  streaming = false,
}) => {
  return (
    <div className="as-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre({ children }) {
            let lang = '';
            if (React.isValidElement<{ className?: string }>(children)) {
              const cls = children.props.className || '';
              const match = /language-([\w-]+)/.exec(cls);
              if (match) lang = match[1];
            }
            const codeText = extractPlainText(children).replace(/\n$/, '');
            return (
              <CodeBlock language={lang} codeText={codeText}>
                {children}
              </CodeBlock>
            );
          },
          a({ href, children }) {
            const safeHref =
              href && (href.startsWith('http://') || href.startsWith('https://'))
                ? href
                : undefined;
            if (!safeHref) return <span>{children}</span>;
            return (
              <a href={safeHref} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {streaming && <span className="streaming-cursor" aria-hidden="true" />}
    </div>
  );
};
