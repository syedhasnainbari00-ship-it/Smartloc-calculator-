import { useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import {
  APP_VERSION,
  type AngleMode,
  type CalcMode,
  type CalcSettings,
  type DecimalPrecision,
  type ThemeMode,
} from '../types/calculator';
import { isVibrationSupported, playKeyFeedback } from '../utils/feedback';
import { AndroidInstallPanel } from './AndroidInstallPanel';

interface SettingsViewProps {
  settings: CalcSettings;
  onUpdateSettings: (patch: Partial<CalcSettings>) => void;
  onResetSettings: () => void;
}

const PRECISION_OPTIONS: { value: DecimalPrecision; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 2, label: '2' },
  { value: 4, label: '4' },
  { value: 6, label: '6' },
  { value: 8, label: '8' },
  { value: 10, label: '10' },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
}: SettingsViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const vibSupported = isVibrationSupported();

  const toggleSwitch = (checked: boolean, onChange: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9480F] ${
        checked ? 'bg-[#D9480F]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 mt-0.5 ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          All preferences are saved locally and work completely offline.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h2>
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Color theme
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose between Dark matte obsidian and Light alabaster surfaces
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Theme mode"
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#171B24] border border-slate-200 dark:border-slate-800 shrink-0"
          >
            {(['dark', 'light'] as ThemeMode[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={settings.theme === t}
                onClick={() => onUpdateSettings({ theme: t })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.theme === t
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span className="capitalize">{t}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Calculator Preferences */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
        <div className="px-5 sm:px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Calculator Preferences
          </h2>
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Default startup mode
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Which keypad opens when SmartCalc Pro launches
            </div>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#171B24] border border-slate-200 dark:border-slate-800 shrink-0">
            {(['basic', 'scientific'] as CalcMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateSettings({ defaultMode: m })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.defaultMode === m
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Angle unit
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Applies to sin, cos, tan, and inverse trigonometric functions
            </div>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#171B24] border border-slate-200 dark:border-slate-800 shrink-0">
            {(['DEG', 'RAD'] as AngleMode[]).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => onUpdateSettings({ angleMode: unit })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.angleMode === unit
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Comma number formatting
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Format thousands separators (e.g., 1,234,567.89)
            </div>
          </div>
          {toggleSwitch(
            settings.formatCommas,
            () => onUpdateSettings({ formatCommas: !settings.formatCommas }),
            'Toggle comma number formatting'
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Decimal precision
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Auto trims trailing zeros; fixed enforces decimal places
            </div>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-[#171B24] border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
            {PRECISION_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => onUpdateSettings({ decimalPrecision: opt.value })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.decimalPrecision === opt.value
                    ? 'bg-white dark:bg-[#252B38] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Sound & Haptics */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
        <div className="px-5 sm:px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Sound & Haptics
          </h2>
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Key press sound
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Subtle offline synthesized audio feedback for buttons
            </div>
          </div>
          {toggleSwitch(
            settings.soundEnabled,
            () => {
              const next = !settings.soundEnabled;
              onUpdateSettings({ soundEnabled: next });
              if (next) playKeyFeedback('digit', true, false);
            },
            'Toggle key press sound'
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Vibration feedback
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {vibSupported
                ? 'Gentle haptic pulse on supported Android devices'
                : 'Not supported by this browser/device'}
            </div>
          </div>
          {toggleSwitch(
            settings.vibrationEnabled,
            () => {
              const next = !settings.vibrationEnabled;
              onUpdateSettings({ vibrationEnabled: next });
              if (next && vibSupported) playKeyFeedback('digit', false, true);
            },
            'Toggle vibration feedback'
          )}
        </div>
      </section>

      {/* Install & Offline Readiness */}
      <section className="rounded-3xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
        <div className="px-5 sm:px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Install & Android APK
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            SmartCalc Pro v{APP_VERSION} · Offline-first standalone app with zero unnecessary permissions
          </p>
        </div>

        <div className="px-5 sm:px-6 py-5">
          <AndroidInstallPanel />
        </div>

        <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Reset all settings
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Restore default theme, precision, sound, and mode preferences (keeps your history)
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Reset Settings Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-settings-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13161D] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h2 id="reset-settings-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Reset settings to defaults?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Theme, startup mode, angle unit, decimal precision, sound, and vibration preferences will return to their initial values.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSettings();
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#D9480F] hover:bg-[#C2410C] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Reset Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
