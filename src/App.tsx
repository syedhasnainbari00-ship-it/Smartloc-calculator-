import { useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  History as HistoryIcon,
  Moon,
  Settings as SettingsIcon,
  Sun,
  X,
} from 'lucide-react';
import { AndroidInstallPanel } from './components/AndroidInstallPanel';
import { CalculatorView } from './components/CalculatorView';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PerformanceView } from './components/PerformanceView';
import { SettingsView } from './components/SettingsView';
import {
  DEFAULT_SETTINGS,
  type AngleMode,
  type CalcMode,
  type CalcSettings,
  type HistoryEntry,
  type NavTab,
  type PerformanceStats,
} from './types/calculator';
import { measureAppLaunchMs } from './utils/deviceMetrics';
import {
  loadHistory,
  loadSettings,
  loadStats,
  recordEvaluationStat,
  saveHistory,
  saveSettings,
  saveStats,
} from './utils/storage';

const NAV_ITEMS: { id: NavTab; label: string; mobileLabel: string; icon: typeof Calculator }[] = [
  { id: 'calculator', label: 'Calculator', mobileLabel: 'Calc', icon: Calculator },
  { id: 'history', label: 'History', mobileLabel: 'History', icon: HistoryIcon },
  { id: 'performance', label: 'Performance', mobileLabel: 'Perf', icon: Activity },
  { id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const [settings, setSettings] = useState<CalcSettings>(() => loadSettings());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [stats, setStats] = useState<PerformanceStats>(() => loadStats());

  const [activeTab, setActiveTab] = useState<NavTab>('calculator');
  const [calcMode, setCalcMode] = useState<CalcMode>(() => loadSettings().defaultMode);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  // Active calculator state preserved across tab switches
  const [expression, setExpression] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Real session telemetry
  const [sessionStartMs] = useState(() => Date.now());
  const [appLaunchMs] = useState<number | null>(() => measureAppLaunchMs());
  const [sessionCalculations, setSessionCalculations] = useState(0);
  const [sessionErrors, setSessionErrors] = useState(0);

  // Sync theme class on <html> and mobile status bar color
  useEffect(() => {
    const root = document.documentElement;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      metaTheme?.setAttribute('content', '#0B0D11');
    } else {
      root.classList.remove('dark');
      metaTheme?.setAttribute('content', '#F4F6F9');
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  const handleUpdateSettings = (patch: Partial<CalcSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    setCalcMode(DEFAULT_SETTINGS.defaultMode);
  };

  const handleAngleModeChange = (angleMode: AngleMode) => {
    setSettings((prev) => ({ ...prev, angleMode }));
  };

  const handleCommitCalculation = (entry: HistoryEntry, durationMs: number) => {
    setHistory((prev) => [entry, ...prev].slice(0, 250));
    setSessionCalculations((c) => c + 1);
    setStats((prev) =>
      recordEvaluationStat(prev, {
        id: entry.id,
        durationMs,
        expression: entry.expression,
        isError: false,
        timestamp: entry.timestamp,
      })
    );
  };

  const handleRecordError = (expr: string, durationMs: number) => {
    setSessionErrors((c) => c + 1);
    setStats((prev) =>
      recordEvaluationStat(prev, {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        durationMs,
        expression: expr,
        isError: true,
        timestamp: Date.now(),
      })
    );
  };

  const handleReuseHistory = (entry: HistoryEntry) => {
    setExpression(entry.expression);
    setCalcMode(entry.mode);
    setJustEvaluated(false);
    setErrorText(null);
    setActiveTab('calculator');
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const toggleQuickTheme = () => {
    handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100">
      {/* Top Bar — 3-Zone Contract on Desktop, Compact 48px Bar on Mobile */}
      <header className="sticky top-0 z-30 h-12 lg:h-16 bg-[#F4F6F9]/90 dark:bg-[#0B0D11]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className="font-display text-lg lg:text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            SmartCalc Pro
          </button>

          {/* Zone 2: Concise single-line desktop nav links */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#D9480F]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Theme Switch) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151821] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors shrink-0 cursor-pointer"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'calculator' && (
          <CalculatorView
            expression={expression}
            setExpression={setExpression}
            justEvaluated={justEvaluated}
            setJustEvaluated={setJustEvaluated}
            errorText={errorText}
            setErrorText={setErrorText}
            mode={calcMode}
            setMode={setCalcMode}
            settings={settings}
            onAngleModeChange={handleAngleModeChange}
            onCommitCalculation={handleCommitCalculation}
            onRecordError={handleRecordError}
            history={history}
            stats={stats}
            onReuseHistory={handleReuseHistory}
            onNavigateHistory={() => setActiveTab('history')}
            onOpenInstallModal={() => setInstallModalOpen(true)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            settings={settings}
            onReuseEntry={handleReuseHistory}
            onDeleteEntry={handleDeleteHistory}
            onClearHistory={handleClearHistory}
            onOpenCalculator={() => setActiveTab('calculator')}
          />
        )}

        {activeTab === 'performance' && (
          <PerformanceView
            stats={stats}
            appLaunchMs={appLaunchMs}
            sessionStartMs={sessionStartMs}
            sessionCalculations={sessionCalculations}
            sessionErrors={sessionErrors}
            historyCount={history.length}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={handleResetSettings}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (56px compact thumb zone) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0E1117]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#D9480F] dark:text-[#FB923C]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[11px] font-medium leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Banner */}
      <OfflineIndicator />

      {/* Android App & APK Packaging Modal */}
      {installModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-apk-modal-title"
          onClick={() => setInstallModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#13161D] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2
                  id="android-apk-modal-title"
                  className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
                >
                  Install SmartCalc Pro on Android
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Direct home-screen install or signed APK packaging kit
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              <AndroidInstallPanel compact />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
