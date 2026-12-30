import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Delete,
  History as HistoryIcon,
  RotateCcw,
  Share2,
  Smartphone,
} from 'lucide-react';
import {
  evaluateExpression,
  formatExpressionWithCommas,
  getUnclosedParenCount,
  toggleSignInExpression,
} from '../engine/calculatorEngine';
import type {
  AngleMode,
  CalcMode,
  CalcSettings,
  HistoryEntry,
  PerformanceStats,
} from '../types/calculator';
import { playKeyFeedback } from '../utils/feedback';

interface CalculatorViewProps {
  expression: string;
  setExpression: (expr: string) => void;
  justEvaluated: boolean;
  setJustEvaluated: (v: boolean) => void;
  errorText: string | null;
  setErrorText: (v: string | null) => void;
  mode: CalcMode;
  setMode: (mode: CalcMode) => void;
  settings: CalcSettings;
  onAngleModeChange: (angle: AngleMode) => void;
  onCommitCalculation: (entry: HistoryEntry, durationMs: number) => void;
  onRecordError: (expr: string, durationMs: number) => void;
  history: HistoryEntry[];
  stats: PerformanceStats;
  onReuseHistory: (entry: HistoryEntry) => void;
  onNavigateHistory: () => void;
  onOpenInstallModal: () => void;
}

const OPERATORS = ['+', '-', '×', '÷', '^'];

function isOperatorChar(ch: string): boolean {
  return OPERATORS.includes(ch);
}

function getLastNumberSegment(expr: string): string {
  const match = expr.match(/(\d*\.?\d*)$/);
  return match ? match[1] : '';
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function CalculatorView({
  expression,
  setExpression,
  justEvaluated,
  setJustEvaluated,
  errorText,
  setErrorText,
  mode,
  setMode,
  settings,
  onAngleModeChange,
  onCommitCalculation,
  onRecordError,
  history,
  stats,
  onReuseHistory,
  onNavigateHistory,
  onOpenInstallModal,
}: CalculatorViewProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [lastSubmittedExpr, setLastSubmittedExpr] = useState<string | null>(null);
  const exprScrollRef = useRef<HTMLDivElement>(null);

  const feedback = (kind: 'digit' | 'operator' | 'action' | 'equals' | 'error') => {
    playKeyFeedback(kind, settings.soundEnabled, settings.vibrationEnabled);
  };

  // Real-time preview calculation while typing (does NOT log to history/errors until '=' is pressed)
  const trimmedExpr = expression.trim();
  const previewEval =
    trimmedExpr && !errorText && !justEvaluated
      ? evaluateExpression(trimmedExpr, {
          angleMode: settings.angleMode,
          formatCommas: settings.formatCommas,
          decimalPrecision: settings.decimalPrecision,
          autoCloseParens: true,
        })
      : null;

  const livePreviewText =
    previewEval && previewEval.ok && trimmedExpr !== previewEval.rawString
      ? previewEval.formatted
      : null;

  const displayExpression = expression
    ? formatExpressionWithCommas(expression, settings.formatCommas)
    : '0';

  const unclosedParens = getUnclosedParenCount(expression);

  // Auto-scroll expression display to the end when typing
  useEffect(() => {
    if (exprScrollRef.current) {
      exprScrollRef.current.scrollLeft = exprScrollRef.current.scrollWidth;
    }
  }, [displayExpression]);

  const appendDigit = (digit: string) => {
    feedback('digit');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (justEvaluated) {
      setExpression(digit === '.' ? '0.' : digit);
      setJustEvaluated(false);
      return;
    }

    if (digit === '.') {
      const lastSeg = getLastNumberSegment(expression);
      if (lastSeg.includes('.')) return;
      if (!expression || isOperatorChar(expression.slice(-1)) || expression.slice(-1) === '(') {
        setExpression(expression + '0.');
      } else if (expression.slice(-1) === ')' || expression.slice(-1) === 'π' || expression.slice(-1) === 'e' || expression.slice(-1) === '!' || expression.slice(-1) === '%') {
        setExpression(expression + '×0.');
      } else {
        setExpression(expression + '.');
      }
      return;
    }

    if (expression === '0' && digit !== '.') {
      setExpression(digit);
      return;
    }
    setExpression(expression + digit);
  };

  const appendOperator = (op: string) => {
    feedback('operator');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (justEvaluated) {
      setJustEvaluated(false);
    }

    if (!expression) {
      if (op === '-') {
        setExpression('-');
      } else {
        setExpression('0' + op);
      }
      return;
    }

    const last = expression.slice(-1);
    if (last === '(') {
      if (op === '-') setExpression(expression + '-');
      return;
    }
    if (isOperatorChar(last)) {
      setExpression(expression.slice(0, -1) + op);
      return;
    }
    setExpression(expression + op);
  };

  const appendConstant = (sym: string) => {
    feedback('digit');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (justEvaluated) {
      setExpression(sym);
      setJustEvaluated(false);
      return;
    }
    setExpression(expression === '0' ? sym : expression + sym);
  };

  const appendFunction = (fnPrefix: string) => {
    feedback('operator');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (justEvaluated) {
      // Apply scientific function around the previous result for fast chaining
      const wrapped = `${fnPrefix}${expression})`;
      setExpression(wrapped);
      setJustEvaluated(false);
      return;
    }
    setExpression(expression === '0' ? fnPrefix : expression + fnPrefix);
  };

  const appendPostfix = (suffix: string) => {
    feedback('operator');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (!expression) return;
    const last = expression.slice(-1);
    if (isOperatorChar(last) || last === '(') return;
    setJustEvaluated(false);
    setExpression(expression + suffix);
  };

  const appendParen = (paren: '(' | ')') => {
    feedback('operator');
    setErrorText(null);
    setLastSubmittedExpr(null);

    if (paren === '(') {
      if (justEvaluated) {
        setExpression('(');
        setJustEvaluated(false);
        return;
      }
      setExpression(expression === '0' ? '(' : expression + '(');
    } else {
      if (unclosedParens <= 0) return;
      const last = expression.slice(-1);
      if (last === '(' || isOperatorChar(last)) return;
      setExpression(expression + ')');
    }
  };

  const handleToggleSign = () => {
    feedback('action');
    setErrorText(null);
    setLastSubmittedExpr(null);
    if (!expression || expression === '0') return;
    setExpression(toggleSignInExpression(expression));
    setJustEvaluated(false);
  };

  const handleClear = () => {
    feedback('action');
    setExpression('');
    setErrorText(null);
    setJustEvaluated(false);
    setLastSubmittedExpr(null);
  };

  const handleBackspace = () => {
    feedback('action');
    setErrorText(null);
    setLastSubmittedExpr(null);
    if (justEvaluated) {
      setExpression('');
      setJustEvaluated(false);
      return;
    }
    if (!expression) return;

    // Smart delete for multi-character function prefixes like "sin⁻¹(", "cbrt(", "sqrt(", "sin("
    const multiTokens = ['sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'sqrt(', 'cbrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', '√(', '∛(', 'e^('];
    for (const tok of multiTokens) {
      if (expression.endsWith(tok)) {
        setExpression(expression.slice(0, -tok.length));
        return;
      }
    }
    setExpression(expression.slice(0, -1));
  };

  const handleEquals = () => {
    if (!trimmedExpr) {
      feedback('action');
      return;
    }

    const result = evaluateExpression(trimmedExpr, {
      angleMode: settings.angleMode,
      formatCommas: settings.formatCommas,
      decimalPrecision: settings.decimalPrecision,
      autoCloseParens: true,
    });

    if (!result.ok) {
      feedback('error');
      setErrorText(result.error);
      onRecordError(trimmedExpr, result.durationMs);
      return;
    }

    feedback('equals');
    setErrorText(null);

    const closedExpr =
      unclosedParens > 0 ? trimmedExpr + ')'.repeat(unclosedParens) : trimmedExpr;

    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: closedExpr,
      result: result.formatted,
      rawResult: result.value,
      mode,
      angleMode: settings.angleMode,
      timestamp: Date.now(),
      durationMs: result.durationMs,
    };

    setLastSubmittedExpr(closedExpr);
    setExpression(result.rawString);
    setJustEvaluated(true);
    onCommitCalculation(entry, result.durationMs);
  };

  const handleCopy = async () => {
    const valueToCopy = justEvaluated
      ? formatExpressionWithCommas(expression, settings.formatCommas)
      : livePreviewText || (expression ? displayExpression : '0');
    try {
      await navigator.clipboard.writeText(valueToCopy);
      setCopied(true);
      feedback('action');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy method
      try {
        const area = document.createElement('textarea');
        area.value = valueToCopy;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
        setCopied(true);
        feedback('action');
        window.setTimeout(() => setCopied(false), 1800);
      } catch {
        setShareFeedback('Copy unavailable');
        window.setTimeout(() => setShareFeedback(null), 1800);
      }
    }
  };

  const handleShare = async () => {
    const resultText = justEvaluated
      ? formatExpressionWithCommas(expression, settings.formatCommas)
      : livePreviewText || displayExpression;
    const shareText = lastSubmittedExpr
      ? `${lastSubmittedExpr} = ${resultText}`
      : `${displayExpression} = ${resultText}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SmartCalc Pro Result',
          text: shareText,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setShareFeedback('Result copied to share');
      feedback('action');
      window.setTimeout(() => setShareFeedback(null), 2000);
    } catch {
      setShareFeedback('Sharing unavailable');
      window.setTimeout(() => setShareFeedback(null), 2000);
    }
  };

  // Full keyboard input support
  const handlersRef = useRef({
    appendDigit,
    appendOperator,
    appendPostfix,
    appendParen,
    handleEquals,
    handleBackspace,
    handleClear,
    appendConstant,
  });
  handlersRef.current = {
    appendDigit,
    appendOperator,
    appendPostfix,
    appendParen,
    handleEquals,
    handleBackspace,
    handleClear,
    appendConstant,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const h = handlersRef.current;
      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        h.appendDigit(e.key);
      } else if (e.key === '+') {
        e.preventDefault();
        h.appendOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        h.appendOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        h.appendOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        h.appendOperator('÷');
      } else if (e.key === '^') {
        e.preventDefault();
        h.appendOperator('^');
      } else if (e.key === '%') {
        e.preventDefault();
        h.appendPostfix('%');
      } else if (e.key === '!') {
        e.preventDefault();
        h.appendPostfix('!');
      } else if (e.key === '(') {
        e.preventDefault();
        h.appendParen('(');
      } else if (e.key === ')') {
        e.preventDefault();
        h.appendParen(')');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        h.handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        h.handleBackspace();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') {
        e.preventDefault();
        h.handleClear();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        h.appendConstant('π');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Dynamic font size so long numbers/expressions never clip
  const exprLength = displayExpression.length;
  const exprFontClass =
    exprLength > 20
      ? 'text-2xl sm:text-3xl'
      : exprLength > 13
        ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-5xl';

  const recentHistory = history.slice(0, 6);

  const keyBase =
    'calc-key flex items-center justify-center rounded-2xl font-medium select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9480F]';
  const numKeyClass = `${keyBase} bg-white dark:bg-[#191D26] text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#222733] font-mono text-xl sm:text-2xl tabular-nums`;
  const opKeyClass = `${keyBase} bg-[#EFE7E2] dark:bg-[#261F1B] text-[#B83B0B] dark:text-[#FB923C] border border-[#E6D5CC] dark:border-[#3D2A20] hover:bg-[#E7DBD3] dark:hover:bg-[#312620] text-2xl font-semibold`;
  const utilKeyClass = `${keyBase} bg-slate-200/85 dark:bg-[#232936] text-slate-800 dark:text-slate-200 border border-slate-300/60 dark:border-slate-700/60 hover:bg-slate-300/75 dark:hover:bg-[#2C3344] text-base sm:text-lg font-semibold`;
  const sciKeyClass = `${keyBase} bg-slate-100 dark:bg-[#161A22] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-[#202632] text-sm font-medium min-h-[42px] sm:min-h-[46px]`;
  const equalsKeyClass = `${keyBase} bg-[#D9480F] hover:bg-[#C2410C] text-white text-2xl sm:text-3xl font-semibold shadow-sm`;

  const keyHeight = mode === 'scientific' ? 'h-12 sm:h-14 lg:h-[58px]' : 'h-14 sm:h-16 lg:h-[64px]';

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-20 lg:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Main Calculator Instrument */}
        <section
          aria-label="Calculator"
          className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3 sm:gap-4"
        >
          {/* Mode Toolbar */}
          <div className="flex items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Calculator mode"
              className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#151821] border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'basic'}
                onClick={() => {
                  feedback('action');
                  setMode('basic');
                }}
                className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'basic'
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Basic
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'scientific'}
                onClick={() => {
                  feedback('action');
                  setMode('scientific');
                }}
                className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'scientific'
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Scientific
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {mode === 'scientific' && (
                <button
                  type="button"
                  onClick={() => {
                    feedback('action');
                    onAngleModeChange(settings.angleMode === 'DEG' ? 'RAD' : 'DEG');
                  }}
                  title="Toggle Degrees / Radians"
                  className="px-3 py-1.5 rounded-lg bg-slate-200/80 dark:bg-[#191D26] border border-slate-300/60 dark:border-slate-800 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-[#242A37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.angleMode}
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy calculation result"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151821] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share calculation result"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151821] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <button
                type="button"
                onClick={onOpenInstallModal}
                aria-label="Install Android App or Download APK"
                title="Android App & APK"
                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg border border-[#D9480F]/35 dark:border-[#FB923C]/35 bg-[#D9480F]/10 dark:bg-[#FB923C]/10 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:bg-[#D9480F]/15 dark:hover:bg-[#FB923C]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" />
                <span>APK</span>
              </button>
            </div>
          </div>

          {/* Display Panel */}
          <div className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800/90 px-4 sm:px-6 pt-4 pb-4 flex flex-col justify-between min-h-[126px] sm:min-h-[154px]">
            {/* Upper subtle metadata / previous equation */}
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 min-h-[20px]">
              <div className="flex items-center gap-2 font-medium truncate">
                <span>{mode === 'scientific' ? 'Scientific' : 'Standard'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{settings.angleMode}</span>
                {shareFeedback && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{shareFeedback}</span>
                  </>
                )}
              </div>
              {lastSubmittedExpr && (
                <div className="font-mono tabular-nums truncate text-right max-w-[60%]">
                  {formatExpressionWithCommas(lastSubmittedExpr, settings.formatCommas)} =
                </div>
              )}
              {!lastSubmittedExpr && unclosedParens > 0 && (
                <div className="font-mono tabular-nums text-right text-amber-600 dark:text-amber-400">
                  {unclosedParens} unclosed )
                </div>
              )}
            </div>

            {/* Primary Expression Display */}
            <div
              ref={exprScrollRef}
              aria-live="polite"
              aria-label="Current expression"
              className="mt-2 w-full overflow-x-auto text-right scrollbar-none"
            >
              <div
                className={`font-mono font-semibold tracking-tight tabular-nums leading-tight whitespace-nowrap ${exprFontClass} ${
                  errorText
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-50'
                }`}
              >
                {displayExpression}
              </div>
            </div>

            {/* Live Preview or Error Message */}
            <div className="mt-2 flex items-center justify-end min-h-[28px]">
              {errorText ? (
                <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400 text-right">
                  {errorText}
                </p>
              ) : livePreviewText ? (
                <div className="font-mono text-lg sm:text-xl font-medium text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  = {livePreviewText}
                </div>
              ) : stats.lastResponseMs !== null && justEvaluated ? (
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  Evaluated in {stats.lastResponseMs.toFixed(3)} ms
                </div>
              ) : null}
            </div>
          </div>

          {/* Scientific Function Keypad */}
          {mode === 'scientific' && (
            <div
              aria-label="Scientific functions"
              className="grid grid-cols-5 gap-1.5 sm:gap-2"
            >
              <button type="button" onClick={() => appendFunction('sin(')} className={sciKeyClass}>
                sin
              </button>
              <button type="button" onClick={() => appendFunction('cos(')} className={sciKeyClass}>
                cos
              </button>
              <button type="button" onClick={() => appendFunction('tan(')} className={sciKeyClass}>
                tan
              </button>
              <button type="button" onClick={() => appendFunction('log(')} className={sciKeyClass}>
                log
              </button>
              <button type="button" onClick={() => appendFunction('ln(')} className={sciKeyClass}>
                ln
              </button>

              <button type="button" onClick={() => appendFunction('sin⁻¹(')} className={sciKeyClass}>
                sin⁻¹
              </button>
              <button type="button" onClick={() => appendFunction('cos⁻¹(')} className={sciKeyClass}>
                cos⁻¹
              </button>
              <button type="button" onClick={() => appendFunction('tan⁻¹(')} className={sciKeyClass}>
                tan⁻¹
              </button>
              <button type="button" onClick={() => appendFunction('e^(')} className={sciKeyClass}>
                eˣ
              </button>
              <button type="button" onClick={() => appendPostfix('!')} className={sciKeyClass}>
                n!
              </button>

              <button type="button" onClick={() => appendPostfix('^2')} className={sciKeyClass}>
                x²
              </button>
              <button type="button" onClick={() => appendPostfix('^3')} className={sciKeyClass}>
                x³
              </button>
              <button type="button" onClick={() => appendFunction('√(')} className={sciKeyClass}>
                √x
              </button>
              <button type="button" onClick={() => appendFunction('∛(')} className={sciKeyClass}>
                ∛x
              </button>
              <button type="button" onClick={() => appendOperator('^')} className={sciKeyClass}>
                xʸ
              </button>

              <button type="button" onClick={() => appendParen('(')} className={sciKeyClass}>
                (
              </button>
              <button type="button" onClick={() => appendParen(')')} className={sciKeyClass}>
                )
              </button>
              <button type="button" onClick={() => appendConstant('π')} className={sciKeyClass}>
                π
              </button>
              <button type="button" onClick={() => appendConstant('e')} className={sciKeyClass}>
                e
              </button>
              <button
                type="button"
                onClick={() => appendFunction('1÷(')}
                className={sciKeyClass}
              >
                1/x
              </button>
            </div>
          )}

          {/* Primary Numeric & Operator Keypad */}
          <div aria-label="Primary keypad" className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {/* Row 1 */}
            <button
              type="button"
              onClick={handleClear}
              className={`${utilKeyClass} ${keyHeight} text-[#C2410C] dark:text-[#FB923C]`}
              aria-label="Clear all"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className={`${utilKeyClass} ${keyHeight}`}
              aria-label="Backspace"
            >
              <Delete className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => appendPostfix('%')}
              className={`${utilKeyClass} ${keyHeight}`}
              aria-label="Percent"
            >
              %
            </button>
            <button
              type="button"
              onClick={() => appendOperator('÷')}
              className={`${opKeyClass} ${keyHeight}`}
              aria-label="Divide"
            >
              ÷
            </button>

            {/* Row 2 */}
            <button type="button" onClick={() => appendDigit('7')} className={`${numKeyClass} ${keyHeight}`}>
              7
            </button>
            <button type="button" onClick={() => appendDigit('8')} className={`${numKeyClass} ${keyHeight}`}>
              8
            </button>
            <button type="button" onClick={() => appendDigit('9')} className={`${numKeyClass} ${keyHeight}`}>
              9
            </button>
            <button
              type="button"
              onClick={() => appendOperator('×')}
              className={`${opKeyClass} ${keyHeight}`}
              aria-label="Multiply"
            >
              ×
            </button>

            {/* Row 3 */}
            <button type="button" onClick={() => appendDigit('4')} className={`${numKeyClass} ${keyHeight}`}>
              4
            </button>
            <button type="button" onClick={() => appendDigit('5')} className={`${numKeyClass} ${keyHeight}`}>
              5
            </button>
            <button type="button" onClick={() => appendDigit('6')} className={`${numKeyClass} ${keyHeight}`}>
              6
            </button>
            <button
              type="button"
              onClick={() => appendOperator('-')}
              className={`${opKeyClass} ${keyHeight}`}
              aria-label="Subtract"
            >
              −
            </button>

            {/* Row 4 */}
            <button type="button" onClick={() => appendDigit('1')} className={`${numKeyClass} ${keyHeight}`}>
              1
            </button>
            <button type="button" onClick={() => appendDigit('2')} className={`${numKeyClass} ${keyHeight}`}>
              2
            </button>
            <button type="button" onClick={() => appendDigit('3')} className={`${numKeyClass} ${keyHeight}`}>
              3
            </button>
            <button
              type="button"
              onClick={() => appendOperator('+')}
              className={`${opKeyClass} ${keyHeight}`}
              aria-label="Add"
            >
              +
            </button>

            {/* Row 5 */}
            <button
              type="button"
              onClick={handleToggleSign}
              className={`${numKeyClass} ${keyHeight} text-lg`}
              aria-label="Toggle positive or negative"
            >
              +/−
            </button>
            <button type="button" onClick={() => appendDigit('0')} className={`${numKeyClass} ${keyHeight}`}>
              0
            </button>
            <button type="button" onClick={() => appendDigit('.')} className={`${numKeyClass} ${keyHeight}`}>
              .
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className={`${equalsKeyClass} ${keyHeight}`}
              aria-label="Equals"
            >
              =
            </button>
          </div>
        </section>

        {/* Desktop Companion Panel: Recent History & Session Summary */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 flex-col rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent History
            </h2>
            <button
              type="button"
              onClick={onNavigateHistory}
              className="text-xs font-medium text-[#D9480F] hover:text-[#C2410C] dark:text-[#FB923C] dark:hover:text-[#FDBA74] transition-colors cursor-pointer"
            >
              View all ({history.length})
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/70 min-h-[300px]">
            {recentHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center px-6 py-14 text-slate-500 dark:text-slate-400">
                <HistoryIcon className="h-8 w-8 mb-3 opacity-40" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No calculations yet
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Evaluate an expression and tap any saved entry here to reuse it instantly.
                </p>
              </div>
            ) : (
              recentHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onReuseHistory(item)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-[#171B24] transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate font-mono">
                      {formatExpressionWithCommas(item.expression, settings.formatCommas)}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatRelativeTime(item.timestamp)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                      = {item.result}
                    </span>
                    <RotateCcw className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Quick Real Telemetry Strip */}
          <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0E1117] border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Saved</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.totalCalculations}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Errors</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.totalErrors}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Last eval</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.lastResponseMs !== null ? `${stats.lastResponseMs.toFixed(2)} ms` : '—'}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
