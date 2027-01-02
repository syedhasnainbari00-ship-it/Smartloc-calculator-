import { DEFAULT_SETTINGS } from '../types/calculator';

const read = (key: string, fallback: any) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const write = (key: string, value: any) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

export const loadSettings = () => ({ ...DEFAULT_SETTINGS, ...read('calc-settings', {}) });
export const saveSettings = (s: any) => write('calc-settings', s);
export const loadHistory = () => read('calc-history', []);
export const saveHistory = (h: any) => write('calc-history', h);
export const loadStats = () => read('calc-stats', null);
export const saveStats = (s: any) => write('calc-stats', s);
export function recordEvaluationStat(...args: any[]) {
  const stats = args[0] && typeof args[0] === 'object' ? { ...args[0] } : {};
  const ms = typeof args[1] === 'number' ? args[1] : 0;
  stats.totalEvaluations = (stats.totalEvaluations || 0) + 1;
  stats.evaluations = (stats.evaluations || 0) + 1;
  stats.totalTimeMs = (stats.totalTimeMs || 0) + ms;
  stats.lastEvaluationMs = ms;
  stats.averageTimeMs = stats.totalTimeMs / stats.totalEvaluations;
  saveStats(stats);
  return stats;
}
