import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    // Keep console detail minimal for debugging without crashing silently
    console.error('[Asher AI Bot] Recovered from UI error:', error);
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full flex items-center justify-center bg-[#050814] text-slate-100 p-6">
          <div className="w-full max-w-md rounded-3xl glass-panel-strong border border-white/15 p-6 space-y-4 text-center">
            <div className="h-12 w-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center mx-auto text-amber-300">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Asher AI Bot recovered from an error
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your saved chats, notes, and downloaded models remain safely stored on your device.
              </p>
              {this.state.message && (
                <p className="text-[11px] font-mono text-amber-200/85 bg-black/35 border border-white/10 rounded-xl p-2.5 break-words">
                  {this.state.message}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold text-white"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 min-h-[42px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl btn-neon text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reload App</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
