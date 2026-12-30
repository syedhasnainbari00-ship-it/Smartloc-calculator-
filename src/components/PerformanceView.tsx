import { useEffect, useState } from 'react';
import { CheckCircle2, Play, RefreshCw, XCircle } from 'lucide-react';
import {
  runEngineVerificationSuite,
  type EngineTestResult,
} from '../engine/verificationSuite';
import { APP_VERSION, type PerformanceStats } from '../types/calculator';
import {
  formatUptime,
  readDeviceInfo,
  readMemoryInfo,
  type DeviceInfoSnapshot,
  type MemoryInfoSnapshot,
} from '../utils/deviceMetrics';
import { getStorageEstimateBytes } from '../utils/storage';

interface PerformanceViewProps {
  stats: PerformanceStats;
  appLaunchMs: number | null;
  sessionStartMs: number;
  sessionCalculations: number;
  sessionErrors: number;
  historyCount: number;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Not Available';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function PerformanceView({
  stats,
  appLaunchMs,
  sessionStartMs,
  sessionCalculations,
  sessionErrors,
  historyCount,
}: PerformanceViewProps) {
  const [uptimeSeconds, setUptimeSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - sessionStartMs) / 1000))
  );
  const [memory, setMemory] = useState<MemoryInfoSnapshot>(() => readMemoryInfo());
  const [device, setDevice] = useState<DeviceInfoSnapshot>(() => readDeviceInfo());
  const [storageBytes, setStorageBytes] = useState<number | null>(() => getStorageEstimateBytes());

  const [testRun, setTestRun] = useState<{
    results: EngineTestResult[];
    passedCount: number;
    totalCount: number;
    totalDurationMs: number;
  } | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setUptimeSeconds(Math.max(0, Math.floor((Date.now() - sessionStartMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sessionStartMs]);

  const refreshMetrics = () => {
    setMemory(readMemoryInfo());
    setDevice(readDeviceInfo());
    setStorageBytes(getStorageEstimateBytes());
  };

  useEffect(() => {
    const onResize = () => setDevice(readDeviceInfo());
    window.addEventListener('resize', onResize);
    window.addEventListener('online', onResize);
    window.addEventListener('offline', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('online', onResize);
      window.removeEventListener('offline', onResize);
    };
  }, []);

  const handleRunTests = () => {
    const summary = runEngineVerificationSuite();
    setTestRun(summary);
  };

  // Plot samples oldest -> newest (max 20)
  const chartSamples = [...stats.responseSamples].slice(0, 20).reverse();
  const maxSampleMs = Math.max(
    0.05,
    ...chartSamples.map((s) => s.durationMs)
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-12 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Performance Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live measured runtime metrics · SmartCalc Pro v{APP_VERSION} · Unsupported metrics show “Not Available”
          </p>
        </div>

        <button
          type="button"
          onClick={refreshMetrics}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151821] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh Readings</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <section aria-label="Core performance metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            App Launch Speed
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {appLaunchMs !== null ? `${appLaunchMs} ms` : 'Not Available'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            DOM ready navigation timing
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Last Calculation Time
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.lastResponseMs !== null ? `${stats.lastResponseMs.toFixed(3)} ms` : 'Not Available'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.avgResponseMs !== null
              ? `Avg ${stats.avgResponseMs.toFixed(3)} ms`
              : 'Run a calculation to measure'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            JS Heap Memory Usage
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {memory.available && memory.usedMB !== null
              ? `${memory.usedMB} MB`
              : 'Not Available'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {memory.available && memory.limitMB !== null
              ? `Limit ${memory.limitMB} MB`
              : 'Browser does not expose heap API'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Session Uptime
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatUptime(uptimeSeconds)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Active since launch
          </div>
        </div>
      </section>

      {/* Response Time Chart + Statistics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                Calculation Response Times
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Measured engine evaluation duration across your latest {chartSamples.length} operations (ms)
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {stats.minResponseMs !== null && stats.maxResponseMs !== null
                ? `${stats.minResponseMs.toFixed(3)} – ${stats.maxResponseMs.toFixed(3)} ms`
                : 'No samples'}
            </span>
          </div>

          {chartSamples.length === 0 ? (
            <div className="mt-6 h-44 rounded-2xl bg-slate-50 dark:bg-[#0E1117] border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-center px-6">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Perform calculations in the Calculator tab to populate real measured response times here.
              </p>
            </div>
          ) : (
            <div className="mt-6">
              <div className="h-44 flex items-end gap-1.5 sm:gap-2 px-1" aria-label="Response time bar chart">
                {chartSamples.map((sample) => {
                  const pct = Math.max(10, Math.round((sample.durationMs / maxSampleMs) * 100));
                  return (
                    <div
                      key={sample.id}
                      className="flex-1 h-full flex flex-col items-center justify-end group relative"
                      title={`${sample.expression}: ${sample.durationMs.toFixed(3)} ms${sample.isError ? ' (error)' : ''}`}
                    >
                      <div
                        className={`w-full rounded-t-md transition-opacity ${
                          sample.isError
                            ? 'bg-red-500/85 dark:bg-red-400/85'
                            : 'bg-[#D9480F] dark:bg-[#EA580C]'
                        } group-hover:opacity-80`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Oldest sample</span>
                <span className="font-mono tabular-nums">Peak: {maxSampleMs.toFixed(3)} ms</span>
                <span>Latest sample</span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            Session & Usage Statistics
          </h2>
          <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Total calculations</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.totalCalculations}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Session calculations</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {sessionCalculations}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Total errors handled</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.totalErrors}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Session errors</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {sessionErrors}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">History entries saved</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {historyCount}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Local storage used</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatBytes(storageBytes)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">App version</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                v{APP_VERSION}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Device Information */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
          Device & Platform Information
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Values reported directly by your browser runtime environment
        </p>

        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 divide-y divide-slate-100 dark:divide-slate-800/80 sm:divide-y-0 sm:gap-y-4 text-sm">
          {[
            ['Platform & Browser', device.osAndBrowser],
            ['Screen Resolution', device.screenResolution],
            ['Active Viewport', device.viewportSize],
            ['Pixel Ratio', device.pixelRatio],
            ['CPU Logical Cores', device.cpuCores],
            ['Device Memory', device.deviceMemory],
            ['Touch Support', device.touchSupport],
            ['Display Mode', device.displayMode],
            ['Network Status', device.onlineStatus],
            ['Language', device.language],
          ].map(([label, value]) => (
            <div
              key={label}
              className="py-2.5 sm:py-2 sm:border-b sm:border-slate-100 sm:dark:border-slate-800/80 flex items-center justify-between gap-3"
            >
              <dt className="text-slate-500 dark:text-slate-400 shrink-0">{label}</dt>
              <dd className="font-mono text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 text-right truncate">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Live Engine Verification Test Suite */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Calculation Engine Verification
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Execute 24 real test cases (arithmetic, percentages, precedence, decimals, division by zero, and scientific math) directly against the engine.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunTests}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D9480F] hover:bg-[#C2410C] px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>{testRun ? 'Re-run Tests' : 'Run Verification Tests'}</span>
          </button>
        </div>

        {testRun && (
          <div className="mt-5">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {testRun.passedCount} / {testRun.totalCount} passed
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Total time: {testRun.totalDurationMs.toFixed(3)} ms
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-[#0E1117] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Test Case</th>
                    <th className="py-2.5 px-3 font-medium">Expression</th>
                    <th className="py-2.5 px-3 font-medium">Result</th>
                    <th className="py-2.5 px-3 font-medium text-right">Time</th>
                    <th className="py-2.5 px-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {testRun.results.map((tc) => (
                    <tr key={tc.id} className="hover:bg-slate-50/70 dark:hover:bg-[#161A23]">
                      <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200 font-medium whitespace-nowrap">
                        {tc.label}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {tc.expression}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {tc.actual}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400 text-right tabular-nums whitespace-nowrap">
                        {tc.durationMs.toFixed(3)} ms
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {tc.passed ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
                            <XCircle className="h-3.5 w-3.5" />
                            Fail
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
