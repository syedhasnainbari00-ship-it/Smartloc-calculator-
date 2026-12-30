import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Link2,
  Smartphone,
  Terminal,
  Trash2,
} from 'lucide-react';
import { APP_VERSION } from '../types/calculator';
import { PWAInstallButton } from './PWAInstallButton';

interface AndroidInstallPanelProps {
  compact?: boolean;
}

const APK_URL_STORAGE_KEY = 'smartcalc_hosted_apk_url_v1';

function loadSavedApkUrl(): string {
  try {
    return window.localStorage.getItem(APK_URL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function isValidApkUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AndroidInstallPanel({ compact = false }: AndroidInstallPanelProps) {
  const [copiedKey, setCopiedKey] = useState<'url' | 'cmd' | null>(null);
  const [downloadedKey, setDownloadedKey] = useState<'manifest' | 'workflow' | null>(null);
  const [apkUrlInput, setApkUrlInput] = useState<string>(() => loadSavedApkUrl());
  const [savedApkUrl, setSavedApkUrl] = useState<string>(() => loadSavedApkUrl());
  const [apkUrlError, setApkUrlError] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://your-smartcalc-url.example';

  const host = origin.replace(/^https?:\/\//, '');
  const manifestUrl = `${origin}/manifest.webmanifest`;
  const buildCommands = `npm install -g @bubblewrap/cli\nbubblewrap init --manifest=${manifestUrl}\nbubblewrap build`;

  const copyText = async (key: 'url' | 'cmd', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  const handleDownloadTwaConfig = () => {
    const twaConfig = {
      packageId: 'com.smartcalc.pro',
      host,
      name: 'SmartCalc Pro',
      launcherName: 'SmartCalc',
      display: 'standalone',
      themeColor: '#0B0D11',
      navigationColor: '#0B0D11',
      backgroundColor: '#0B0D11',
      enableNotifications: false,
      startUrl: '/',
      iconUrl: `${origin}/pwa-512x512.png`,
      maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
      monochromeIconUrl: `${origin}/pwa-512x512.png`,
      splashScreenFadeOutDuration: 300,
      signingKey: {
        path: './android.keystore',
        alias: 'smartcalc',
      },
      appVersionName: APP_VERSION,
      appVersionCode: 1,
      shortcuts: [],
      generatorApp: 'bubblewrap-cli',
      webManifestUrl: manifestUrl,
      fallbackType: 'customtabs',
      orientation: 'portrait',
    };

    triggerFileDownload(
      'twa-manifest.json',
      JSON.stringify(twaConfig, null, 2),
      'application/json'
    );
    setDownloadedKey('manifest');
    window.setTimeout(() => setDownloadedKey(null), 2500);
  };

  const handleDownloadWorkflow = () => {
    const workflowYaml = `name: Build SmartCalc Pro Android APK

on:
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - name: Install Bubblewrap CLI
        run: npm install -g @bubblewrap/cli
      - name: Initialize TWA project
        run: |
          if [ ! -f twa-manifest.json ]; then
            bubblewrap init --manifest=${manifestUrl} --skipPwaValidation
          fi
          bubblewrap update --skipVersionUpgrade
      - name: Build Android APK
        run: bubblewrap build --skipPwaValidation
      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: SmartCalcPro-APK
          path: app-release-signed.apk
`;
    triggerFileDownload('build-android-apk.yml', workflowYaml, 'text/yaml');
    setDownloadedKey('workflow');
    window.setTimeout(() => setDownloadedKey(null), 2500);
  };

  const handleSaveApkUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apkUrlInput.trim();
    if (!trimmed) {
      setApkUrlError('Enter a valid https:// download link for your APK file.');
      return;
    }
    if (!isValidApkUrl(trimmed)) {
      setApkUrlError('URL must start with https:// or http://');
      return;
    }
    setApkUrlError(null);
    setSavedApkUrl(trimmed);
    try {
      window.localStorage.setItem(APK_URL_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
  };

  const handleClearApkUrl = () => {
    setApkUrlInput('');
    setSavedApkUrl('');
    setApkUrlError(null);
    try {
      window.localStorage.removeItem(APK_URL_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      {/* Option 1: Direct Home-Screen Install */}
      <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Smartphone className="h-5 w-5 text-[#D9480F] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Direct Android Install (Available Right Now)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Install SmartCalc Pro straight to your Android home screen from Chrome or Edge. Works offline in full standalone app mode with no unknown-sources warning.
              </p>
            </div>
          </div>
          <div className="shrink-0 sm:pl-2">
            <PWAInstallButton variant="settings" />
          </div>
        </div>
      </div>

      {/* Option 2: Direct Hosted APK Download */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <Link2 className="h-4 w-4 text-[#D9480F] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Download SmartCalcPro.apk
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              This web runtime cannot compile a signed <code className="font-mono text-[11px]">.apk</code> binary directly (no Android SDK/Gradle here), and no fake APK file is bundled. If you host your real signed APK file, paste its link below to enable the direct download button inside the app.
            </p>
          </div>
        </div>

        {savedApkUrl ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={savedApkUrl}
              download="SmartCalcPro.apk"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#D9480F] hover:bg-[#C2410C] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Download SmartCalcPro.apk</span>
            </a>
            <button
              type="button"
              onClick={handleClearApkUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove Link</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveApkUrl} className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={apkUrlInput}
                onChange={(e) => {
                  setApkUrlInput(e.target.value);
                  if (apkUrlError) setApkUrlError(null);
                }}
                placeholder="https://example.com/SmartCalcPro.apk"
                aria-label="Hosted APK download URL"
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151821] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D9480F]"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                Enable Download
              </button>
            </div>
            {apkUrlError && (
              <p className="text-xs text-red-600 dark:text-red-400">{apkUrlError}</p>
            )}
          </form>
        )}
      </div>

      {/* Option 3: Real APK Build Kit (No Local Android Studio Required) */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Generate a Real Signed APK / AAB
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Download the pre-configured Bubblewrap manifest or GitHub Actions cloud build file to compile a real, Play Store–ready <code className="font-mono text-[11px]">SmartCalcPro.apk</code> from your live app URL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTwaConfig}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D9480F] hover:bg-[#C2410C] px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloadedKey === 'manifest' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Downloaded twa-manifest.json</span>
              </>
            ) : (
              <>
                <FileJson className="h-3.5 w-3.5" />
                <span>twa-manifest.json</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadWorkflow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151821] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloadedKey === 'workflow' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Downloaded YAML</span>
              </>
            ) : (
              <>
                <FileCode2 className="h-3.5 w-3.5" />
                <span>GitHub APK Workflow</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => copyText('url', origin)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151821] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'url' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>URL Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy App URL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => copyText('cmd', buildCommands)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151821] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F2430] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'cmd' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Commands Copied</span>
              </>
            ) : (
              <>
                <Terminal className="h-3.5 w-3.5" />
                <span>Copy CLI</span>
              </>
            )}
          </button>
        </div>

        <pre className="overflow-x-auto rounded-xl bg-slate-900 dark:bg-[#090B0E] border border-slate-800 px-3.5 py-3 text-[11px] leading-relaxed font-mono text-slate-200">
{buildCommands}
        </pre>
      </div>

      {/* Step-by-Step APK Install Instructions */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
          <Download className="h-3.5 w-3.5 text-[#D9480F]" />
          <span>How to Install Your Signed APK on Android</span>
        </div>
        <ol className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>1. Download the signed <strong>SmartCalcPro.apk</strong> file to your phone.</li>
          <li>2. Open your <strong>Files / File Browser</strong> app and tap the APK file.</li>
          <li>3. If prompted, tap <strong>Settings</strong> and allow <strong>&ldquo;Install from unknown sources&rdquo;</strong> for your file browser.</li>
          <li>4. Tap <strong>Install</strong>, then tap <strong>Open</strong> to launch <strong>SmartCalc Pro</strong> on your device.</li>
        </ol>
      </div>
    </div>
  );
}
