import { ExamPackage, ExamSession, FontSizePreference, StoredPackageRecord } from './types';
import { validateAndNormalizePackage } from './validator';

export const DEFAULT_PACKAGE_ID = 'default-try-out-skd-01';
export const DEFAULT_JSON_ASSET_URL = '/assets/aistudio/try_out_skd_01_2b0fc820.json';
export const MAX_SAVED_CUSTOM_PACKAGES = 5;

const SAVED_PACKAGES_KEY = 'cat_bkn_2026_saved_packages_v1';
const ACTIVE_PACKAGE_KEY = 'cat_bkn_2026_active_package_v1';
const FONT_SIZE_KEY = 'cat_bkn_2026_font_size_v1';
const SESSION_KEY_PREFIX = 'cat_bkn_2026_session_v1_';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getSessionStorageKey(packageId: string): string {
  return `${SESSION_KEY_PREFIX}${packageId}`;
}

function readStoredPackageRecords(): StoredPackageRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(SAVED_PACKAGES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (rec): rec is StoredPackageRecord =>
        typeof rec === 'object' &&
        rec !== null &&
        typeof (rec as StoredPackageRecord).id === 'string'
    );
  } catch {
    return [];
  }
}

export function loadSavedCustomPackages(): ExamPackage[] {
  const records = readStoredPackageRecords();
  const validPackages: ExamPackage[] = [];
  for (const rec of records.slice(0, MAX_SAVED_CUSTOM_PACKAGES)) {
    const result = validateAndNormalizePackage(rec.rawJson, {
      id: rec.id,
      isDefault: false,
      savedAt: rec.savedAt,
      sourceName: rec.sourceName,
    });
    if (result.valid) {
      validPackages.push(result.examPackage);
    }
  }
  return validPackages;
}

export type SavePackageResult =
  | { ok: true; examPackage: ExamPackage; replacedPackageId?: string }
  | { ok: false; limitReached?: boolean; errors: string[] };

export function createTemporaryPackage(
  rawJson: unknown,
  sourceName?: string
): { ok: true; examPackage: ExamPackage } | { ok: false; errors: string[] } {
  const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const validation = validateAndNormalizePackage(rawJson, {
    id: tempId,
    isDefault: false,
    savedAt: new Date().toISOString(),
    sourceName,
  });

  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  return {
    ok: true,
    examPackage: {
      ...validation.examPackage,
      isTemporary: true,
    },
  };
}

export function saveCustomPackageRecord(
  rawJson: unknown,
  sourceName?: string,
  options?: { replaceOldest?: boolean }
): SavePackageResult {
  const newId = `pkg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const savedAt = new Date().toISOString();

  const validation = validateAndNormalizePackage(rawJson, {
    id: newId,
    isDefault: false,
    savedAt,
    sourceName,
  });

  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  if (!isBrowser()) {
    return { ok: true, examPackage: validation.examPackage };
  }

  const existingRecords = readStoredPackageRecords();
  let replacedPackageId: string | undefined;
  let trimmedRecords = [...existingRecords];

  if (trimmedRecords.length >= MAX_SAVED_CUSTOM_PACKAGES) {
    if (!options?.replaceOldest) {
      return {
        ok: false,
        limitReached: true,
        errors: [
          `Batas penyimpanan tercapai (${MAX_SAVED_CUSTOM_PACKAGES}/${MAX_SAVED_CUSTOM_PACKAGES} paket kustom). Hapus salah satu paket lama, aktifkan opsi "Gantikan paket terlama", atau pilih "Muat Sementara".`,
        ],
      };
    }
    const oldest = trimmedRecords[trimmedRecords.length - 1];
    replacedPackageId = oldest?.id;
    trimmedRecords = trimmedRecords.slice(0, MAX_SAVED_CUSTOM_PACKAGES - 1);
  }

  try {
    const nextRecords: StoredPackageRecord[] = [
      {
        id: newId,
        savedAt,
        sourceName,
        rawJson,
      },
      ...trimmedRecords,
    ];
    window.localStorage.setItem(SAVED_PACKAGES_KEY, JSON.stringify(nextRecords));
    if (replacedPackageId) {
      clearExamSession(replacedPackageId);
    }
    return { ok: true, examPackage: validation.examPackage, replacedPackageId };
  } catch {
    return {
      ok: false,
      errors: [
        'Gagal menyimpan paket ke localStorage (kapasitas memori browser penuh). Hapus paket lama atau gunakan mode "Muat Sementara".',
      ],
    };
  }
}

export function deleteCustomPackageRecord(packageId: string): void {
  if (!isBrowser() || packageId === DEFAULT_PACKAGE_ID) return;
  try {
    const existingRecords = readStoredPackageRecords();
    const filtered = existingRecords.filter((rec) => rec.id !== packageId);
    window.localStorage.setItem(SAVED_PACKAGES_KEY, JSON.stringify(filtered));
    clearExamSession(packageId);
    if (getActivePackageId() === packageId) {
      setActivePackageId(DEFAULT_PACKAGE_ID);
    }
  } catch {
    // Ignore storage errors on delete
  }
}

export function getActivePackageId(): string {
  if (!isBrowser()) return DEFAULT_PACKAGE_ID;
  return window.localStorage.getItem(ACTIVE_PACKAGE_KEY) || DEFAULT_PACKAGE_ID;
}

export function setActivePackageId(packageId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACTIVE_PACKAGE_KEY, packageId);
  } catch {
    // Ignore
  }
}

export function loadExamSession(packageId: string): ExamSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(getSessionStorageKey(packageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamSession;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      parsed.packageId !== packageId ||
      typeof parsed.remainingSeconds !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveExamSession(session: ExamSession): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      getSessionStorageKey(session.packageId),
      JSON.stringify({
        ...session,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore quota errors on auto-save
  }
}

export function clearExamSession(packageId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(getSessionStorageKey(packageId));
  } catch {
    // Ignore
  }
}

export function loadFontSizePreference(): FontSizePreference {
  if (!isBrowser()) return 'md';
  const stored = window.localStorage.getItem(FONT_SIZE_KEY);
  if (stored === 'sm' || stored === 'md' || stored === 'lg') {
    return stored;
  }
  return 'md';
}

export function saveFontSizePreference(size: FontSizePreference): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(FONT_SIZE_KEY, size);
  } catch {
    // Ignore
  }
}
