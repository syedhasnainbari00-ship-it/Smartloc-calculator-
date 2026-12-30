import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  History as HistoryIcon,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatExpressionWithCommas } from '../engine/calculatorEngine';
import type { CalcMode, CalcSettings, HistoryEntry } from '../types/calculator';

interface HistoryViewProps {
  history: HistoryEntry[];
  settings: CalcSettings;
  onReuseEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onOpenCalculator: () => void;
}

type FilterMode = 'all' | CalcMode;

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function HistoryView({
  history,
  settings,
  onReuseEntry,
  onDeleteEntry,
  onClearHistory,
  onOpenCalculator,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((entry) => {
      if (filterMode !== 'all' && entry.mode !== filterMode) return false;
      if (!q) return true;
      return (
        entry.expression.toLowerCase().includes(q) ||
        entry.result.toLowerCase().includes(q)
      );
    });
  }, [history, search, filterMode]);

  const handleCopy = async (entry: HistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.result);
    } catch {
      // ignore if unavailable
    }
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === entry.id ? null : prev)), 1600);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-12">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Calculation History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {history.length} {history.length === 1 ? 'entry' : 'entries'} stored locally on this device
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#151821] px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      {history.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expressions or results..."
              aria-label="Search calculation history"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] pl-10 pr-9 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D9480F]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter history by mode"
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#151821] border border-slate-200 dark:border-slate-800 self-start"
          >
            {(['all', 'basic', 'scientific'] as FilterMode[]).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filterMode === item}
                onClick={() => setFilterMode(item)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === item
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* History List */}
      <div className="mt-5 rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
        {history.length === 0 ? (
          <div className="px-6 py-16 text-center flex flex-col items-center">
            <HistoryIcon className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              No saved calculations yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              Every calculation you complete is saved automatically on your device so you can revisit and reuse it anytime.
            </p>
            <button
              type="button"
              onClick={onOpenCalculator}
              className="mt-5 rounded-xl bg-[#D9480F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
            >
              Open Calculator
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No matching calculations found.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterMode('all');
              }}
              className="mt-3 text-xs font-semibold text-[#D9480F] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 hover:bg-slate-50 dark:hover:bg-[#171B24] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onReuseEntry(entry)}
                  className="flex-1 min-w-0 text-left cursor-pointer group"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{entry.mode === 'scientific' ? 'Scientific' : 'Basic'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{entry.angleMode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatTimestamp(entry.timestamp)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{entry.durationMs.toFixed(3)} ms</span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm text-slate-600 dark:text-slate-300 break-all">
                    {formatExpressionWithCommas(entry.expression, settings.formatCommas)}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums break-all">
                      = {entry.result}
                    </span>
                    <RotateCcw className="h-3.5 w-3.5 text-[#D9480F] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(entry)}
                    aria-label="Copy result"
                    className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Delete calculation"
                    className="p-2.5 rounded-xl text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clear Confirmation Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13161D] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h2 id="clear-history-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Clear all history?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This will permanently remove all {history.length} saved calculations from local storage on this device.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClearOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
