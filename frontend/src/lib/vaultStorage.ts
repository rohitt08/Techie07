import type { UnlockedVaultEntry } from '../types/project';

const VAULT_STORAGE_KEY = 'techie07_unlocked_vault_v1';

export function loadVaultEntries(): UnlockedVaultEntry[] {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter(
      (item) => item && item.projectId !== 'demo-confetti' && !String(item.orderId || '').startsWith('order_demo_')
    );
    if (cleaned.length !== parsed.length) {
      saveVaultEntries(cleaned);
    }
    return cleaned;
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
