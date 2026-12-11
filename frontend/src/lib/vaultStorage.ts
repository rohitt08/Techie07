import type { UnlockedVaultEntry } from '../types/project';

const VAULT_STORAGE_KEY = 'techie07_unlocked_vault_v1';

export function loadVaultEntries(): UnlockedVaultEntry[] {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveVaultEntries(entries: UnlockedVaultEntry[]): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors in restricted privacy modes
  }
}

export function upsertVaultEntry(entry: UnlockedVaultEntry): UnlockedVaultEntry[] {
  const current = loadVaultEntries();
  const idx = current.findIndex((item) => item.projectId === entry.projectId);
  if (idx >= 0) {
    current[idx] = entry;
  } else {
    current.unshift(entry);
  }
  saveVaultEntries(current);
  return current;
}

export function formatRemainingSeconds(expiresAtMs: number): {
  expired: boolean;
  label: string;
} {
  const diffSec = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
  if (diffSec === 0) {
    return { expired: true, label: 'EXPIRED' };
  }
  const m = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return { expired: false, label: `${m}:${s}` };
}
