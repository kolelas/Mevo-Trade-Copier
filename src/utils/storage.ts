import { DEFAULT_STATE, STORAGE_KEY } from '../data/defaults';
import type { AppState } from '../types/copier';

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const mergedEndpoints = Array.isArray(parsed.apiEndpoints)
      ? parsed.apiEndpoints.map((ep: { key?: string }, idx: number) =>
          typeof ep?.key === 'string' && !ep.key.startsWith('[SERVER_MANAGED_')
            ? DEFAULT_STATE.apiEndpoints[idx] ?? { ...ep, key: '[SERVER_MANAGED_TOKEN_REF]' }
            : ep
        )
      : DEFAULT_STATE.apiEndpoints;

    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      apiEndpoints: mergedEndpoints,
      expandedGroups: { ...DEFAULT_STATE.expandedGroups, ...(parsed.expandedGroups || {}) },
      filters: { ...DEFAULT_STATE.filters, ...(parsed.filters || {}) },
      subSettings: { ...DEFAULT_STATE.subSettings, ...(parsed.subSettings || {}) },
      slippageShorteners: { ...DEFAULT_STATE.slippageShorteners, ...(parsed.slippageShorteners || {}) },
      riskControls: { ...DEFAULT_STATE.riskControls, ...(parsed.riskControls || {}) },
      failoverConfig: { ...DEFAULT_STATE.failoverConfig, ...(parsed.failoverConfig || {}) },
      onboardingDraft: { ...DEFAULT_STATE.onboardingDraft, ...(parsed.onboardingDraft || {}) },
    };
  } catch (err) {
    console.warn('Failed to parse saved state, falling back to defaults:', err);
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Unable to persist state to localStorage:', err);
  }
}

export function resetSavedState(): AppState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('Unable to clear localStorage:', err);
  }
  return structuredClone(DEFAULT_STATE);
}

export function triggerCsvDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}
