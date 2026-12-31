'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  ExamMode,
  ExamPackage,
  ExamSession,
  FontSizePreference,
  SubtestKey,
} from '@/lib/cat/types';
import { validateAndNormalizePackage } from '@/lib/cat/validator';
import {
  clearExamSession,
  createTemporaryPackage,
  DEFAULT_JSON_ASSET_URL,
  DEFAULT_PACKAGE_ID,
  deleteCustomPackageRecord,
  getActivePackageId,
  loadExamSession,
  loadFontSizePreference,
  loadSavedCustomPackages,
  saveCustomPackageRecord,
  saveExamSession,
  saveFontSizePreference,
  setActivePackageId,
} from '@/lib/cat/storage';
import { LobbyView } from './LobbyView';
import { ExamView } from './ExamView';
import { ResultsView } from './ResultsView';
import { ImportPackageOptions, ImportPackageResponse } from './JsonPackagePanel';

type AppView = 'lobby' | 'exam' | 'results';

export function CatSimulatorApp() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [defaultPackage, setDefaultPackage] = useState<ExamPackage | null>(null);
  const [customPackages, setCustomPackages] = useState<ExamPackage[]>([]);
  const [tempPackages, setTempPackages] = useState<ExamPackage[]>([]);
  const tempRawJsonMapRef = React.useRef<Record<string, { rawJson: unknown; sourceName?: string }>>(
    {}
  );
  const [activePkgId, setActivePkgId] = useState<string>(DEFAULT_PACKAGE_ID);

  const [view, setView] = useState<AppView>('lobby');
  const [selectedMode, setSelectedMode] = useState<ExamMode>('strict');
  const [fontSize, setFontSize] = useState<FontSizePreference>('md');
  const [activeSession, setActiveSession] = useState<ExamSession | null>(null);
  const [sessionSnapshotTick, setSessionSnapshotTick] = useState(0);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const scrollToJsonRef = React.useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchDefaultPackage() {
      try {
        const response = await fetch(DEFAULT_JSON_ASSET_URL, { cache: 'no-store' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: gagal memuat berkas JSON paket bawaan.`);
        }
        const rawJson: unknown = await response.json();
        const validated = validateAndNormalizePackage(rawJson, {
          id: DEFAULT_PACKAGE_ID,
          isDefault: true,
          sourceName: 'try_out_skd_01_2b0fc820.json',
        });

        if (!validated.valid) {
          throw new Error(
            `Berkas paket bawaan gagal validasi skema: ${validated.errors[0] || 'Format tidak valid.'}`
          );
        }

        if (cancelled) return;

        const savedCustom = loadSavedCustomPackages();
        const savedActiveId = getActivePackageId();
        const savedFont = loadFontSizePreference();

        const allIds = new Set([validated.examPackage.id, ...savedCustom.map((p) => p.id)]);
        const resolvedActiveId = allIds.has(savedActiveId)
          ? savedActiveId
          : validated.examPackage.id;

        setDefaultPackage(validated.examPackage);
        setCustomPackages(savedCustom);
        setActivePkgId(resolvedActiveId);
        setFontSize(savedFont);
        setActiveSession(loadExamSession(resolvedActiveId));
        setLoadError(null);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat memuat paket soal bawaan.';
        setLoadError(msg);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchDefaultPackage();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const handleRetryLoad = useCallback(() => {
    setIsLoading(true);
    setLoadError(null);
    setLoadAttempt((n) => n + 1);
  }, []);

  const allPackages = useMemo(() => {
    const base = defaultPackage ? [defaultPackage] : [];
    return [...base, ...tempPackages, ...customPackages];
  }, [defaultPackage, tempPackages, customPackages]);

  const activePackage = useMemo(() => {
    return allPackages.find((p) => p.id === activePkgId) ?? defaultPackage ?? null;
  }, [allPackages, activePkgId, defaultPackage]);

  // Keep per-package progress summary fresh for Package Switcher
  const sessionProgressByPkg = useMemo(() => {
    void sessionSnapshotTick;
    const map: Record<
      string,
      { status: 'in_progress' | 'completed'; answered: number; total: number } | undefined
    > = {};
    for (const pkg of allPackages) {
      const sess = loadExamSession(pkg.id);
      if (sess) {
        map[pkg.id] = {
          status: sess.status,
          answered: Object.keys(sess.answers).length,
          total: pkg.totalQuestions,
        };
      }
    }
    return map;
  }, [allPackages, sessionSnapshotTick]);

  // Smooth scroll to JSON Source panel when coming from Results -> "Ganti Paket JSON"
  useEffect(() => {
    if (view === 'lobby' && scrollToJsonRef.current) {
      scrollToJsonRef.current = false;
      const timerId = window.setTimeout(() => {
        const el = document.getElementById('sumber-paket-json');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(timerId);
    }
  }, [view]);

  const handleSelectPackage = useCallback(
    (packageId: string) => {
      setActivePkgId(packageId);
      const isTemp = tempPackages.some((p) => p.id === packageId);
      if (!isTemp) {
        setActivePackageId(packageId);
      }
      setActiveSession(loadExamSession(packageId));
      setSessionSnapshotTick((t) => t + 1);
    },
    [tempPackages]
  );

  const handleImportPackage = useCallback(
    (
      rawJson: unknown,
      sourceName: string | undefined,
      options: ImportPackageOptions
    ): ImportPackageResponse => {
      if (!options.saveToBrowser) {
        const tempRes = createTemporaryPackage(rawJson, sourceName);
        if (!tempRes.ok) {
          return { ok: false, errors: tempRes.errors };
        }
        tempRawJsonMapRef.current[tempRes.examPackage.id] = { rawJson, sourceName };
        setTempPackages((prev) => [tempRes.examPackage, ...prev]);
        setActivePkgId(tempRes.examPackage.id);
        setActiveSession(null);
        setSessionSnapshotTick((t) => t + 1);
        return { ok: true, examPackage: tempRes.examPackage, savedToBrowser: false };
      }

      const saved = saveCustomPackageRecord(rawJson, sourceName, {
        replaceOldest: options.replaceOldest,
      });
      if (!saved.ok) {
        return saved;
      }
      setCustomPackages((prev) => {
        const filtered = saved.replacedPackageId
          ? prev.filter((p) => p.id !== saved.replacedPackageId)
          : prev;
        return [saved.examPackage, ...filtered];
      });
      setActivePkgId(saved.examPackage.id);
      setActivePackageId(saved.examPackage.id);
      setActiveSession(null);
      setSessionSnapshotTick((t) => t + 1);
      return { ok: true, examPackage: saved.examPackage, savedToBrowser: true };
    },
    []
  );

  const handlePromoteTempPackage = useCallback(
    (packageId: string, replaceOldest: boolean): ImportPackageResponse => {
      const entry = tempRawJsonMapRef.current[packageId];
      if (!entry) {
        return {
          ok: false,
          errors: ['Data mentah paket sementara tidak ditemukan. Silakan unggah ulang berkas JSON.'],
        };
      }

      const saved = saveCustomPackageRecord(entry.rawJson, entry.sourceName, { replaceOldest });
      if (!saved.ok) {
        return saved;
      }

      // Migrate any in-progress session from temp package ID to persisted ID
      const tempSession = loadExamSession(packageId);
      if (tempSession) {
        saveExamSession({ ...tempSession, packageId: saved.examPackage.id });
        clearExamSession(packageId);
      }

      delete tempRawJsonMapRef.current[packageId];
      setTempPackages((prev) => prev.filter((p) => p.id !== packageId));
      setCustomPackages((prev) => {
        const filtered = saved.replacedPackageId
          ? prev.filter((p) => p.id !== saved.replacedPackageId)
          : prev;
        return [saved.examPackage, ...filtered];
      });

      if (activePkgId === packageId) {
        setActivePkgId(saved.examPackage.id);
        setActivePackageId(saved.examPackage.id);
        setActiveSession(loadExamSession(saved.examPackage.id));
      }
      setSessionSnapshotTick((t) => t + 1);
      return { ok: true, examPackage: saved.examPackage, savedToBrowser: true };
    },
    [activePkgId]
  );

  const handleDeletePackage = useCallback(
    (packageId: string) => {
      const isTemp = tempPackages.some((p) => p.id === packageId);
      if (isTemp) {
        delete tempRawJsonMapRef.current[packageId];
        clearExamSession(packageId);
        setTempPackages((prev) => prev.filter((p) => p.id !== packageId));
      } else {
        deleteCustomPackageRecord(packageId);
        setCustomPackages((prev) => prev.filter((p) => p.id !== packageId));
      }

      if (activePkgId === packageId) {
        setActivePkgId(DEFAULT_PACKAGE_ID);
        setActivePackageId(DEFAULT_PACKAGE_ID);
        setActiveSession(loadExamSession(DEFAULT_PACKAGE_ID));
      }
      setSessionSnapshotTick((t) => t + 1);
    },
    [activePkgId, tempPackages]
  );

  const handleChangeFontSize = useCallback((size: FontSizePreference) => {
    setFontSize(size);
    saveFontSizePreference(size);
  }, []);

  const startFreshExam = useCallback(
    (pkg: ExamPackage, startSubtest: SubtestKey, mode: ExamMode) => {
      const startIndex = Math.max(
        0,
        pkg.flatQuestions.findIndex((q) => q.subtest === startSubtest)
      );
      const durationSeconds = Math.max(60, Math.round(pkg.durasiMenit * 60));
      const now = new Date().toISOString();
      const newSession: ExamSession = {
        packageId: pkg.id,
        status: 'in_progress',
        mode,
        answers: {},
        flagged: {},
        currentIndex: startIndex,
        remainingSeconds: durationSeconds,
        durationSeconds,
        elapsedSeconds: 0,
        startedAt: now,
        updatedAt: now,
      };
      saveExamSession(newSession);
      setActiveSession(newSession);
      setSessionSnapshotTick((t) => t + 1);
      setView('exam');
      window.scrollTo({ top: 0 });
    },
    []
  );

  const handleStartExam = useCallback(
    (startSubtest: SubtestKey) => {
      if (!activePackage) return;
      startFreshExam(activePackage, startSubtest, selectedMode);
    },
    [activePackage, selectedMode, startFreshExam]
  );

  const handleResumeSession = useCallback(() => {
    if (!activeSession || activeSession.status !== 'in_progress') return;
    setView('exam');
    window.scrollTo({ top: 0 });
  }, [activeSession]);

  const handleViewCompletedResult = useCallback(() => {
    if (!activeSession || activeSession.status !== 'completed') return;
    setView('results');
    window.scrollTo({ top: 0 });
  }, [activeSession]);

  const handleResetSessionInLobby = useCallback(() => {
    if (!activePackage) return;
    clearExamSession(activePackage.id);
    setActiveSession(null);
    setSessionSnapshotTick((t) => t + 1);
  }, [activePackage]);

  const handleUpdateSession = useCallback((updater: (prev: ExamSession) => ExamSession) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveExamSession(next);
      return next;
    });
  }, []);

  const handleFinishExam = useCallback((autoSubmitted: boolean) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const completed: ExamSession = {
        ...prev,
        status: 'completed',
        remainingSeconds: autoSubmitted ? 0 : prev.remainingSeconds,
        completedAt: new Date().toISOString(),
        autoSubmitted,
      };
      saveExamSession(completed);
      return completed;
    });
    setSessionSnapshotTick((t) => t + 1);
    setView('results');
    window.scrollTo({ top: 0 });
  }, []);

  const handleReturnToLobby = useCallback(() => {
    setSessionSnapshotTick((t) => t + 1);
    setView('lobby');
    window.scrollTo({ top: 0 });
  }, []);

  const handleResetAndRetry = useCallback(() => {
    if (!activePackage) return;
    clearExamSession(activePackage.id);
    const prioritySubtest: SubtestKey = activePackage.availableSections.includes('TKP')
      ? 'TKP'
      : activePackage.availableSections[0];
    const modeToUse = activeSession?.mode ?? selectedMode;
    startFreshExam(activePackage, prioritySubtest, modeToUse);
  }, [activePackage, activeSession, selectedMode, startFreshExam]);

  const handleSwitchJsonFromResults = useCallback(() => {
    setSessionSnapshotTick((t) => t + 1);
    scrollToJsonRef.current = true;
    setView('lobby');
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-lg border border-[#CBD5E1] bg-white p-6 text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#CBD5E1] border-t-[#102A54]" />
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">
            Memuat Paket Soal CAT BKN SKD 2026...
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Memvalidasi skema berkas JSON bawaan dan memulihkan sesi lokal.
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !activePackage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-lg rounded-lg border border-[#FECACA] bg-white p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
            <div>
              <h1 className="text-base font-bold text-[#991B1B]">
                Gagal Memuat Paket Soal Bawaan
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                {loadError || 'Berkas JSON bawaan tidak ditemukan.'}
              </p>
              <button
                type="button"
                onClick={handleRetryLoad}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Coba Muat Ulang
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'exam' && activeSession) {
    return (
      <ExamView
        examPackage={activePackage}
        session={activeSession}
        fontSize={fontSize}
        onChangeFontSize={handleChangeFontSize}
        onUpdateSession={handleUpdateSession}
        onFinishExam={handleFinishExam}
        onReturnToLobby={handleReturnToLobby}
      />
    );
  }

  if (view === 'results' && activeSession) {
    return (
      <ResultsView
        examPackage={activePackage}
        session={activeSession}
        fontSize={fontSize}
        onResetAndRetry={handleResetAndRetry}
        onSwitchJsonPackage={handleSwitchJsonFromResults}
      />
    );
  }

  return (
    <LobbyView
      activePackage={activePackage}
      allPackages={allPackages}
      savedCustomCount={customPackages.length}
      activeSession={activeSession}
      sessionProgressByPkg={sessionProgressByPkg}
      selectedMode={selectedMode}
      onChangeMode={setSelectedMode}
      onStartExam={handleStartExam}
      onResumeSession={handleResumeSession}
      onViewCompletedResult={handleViewCompletedResult}
      onResetSession={handleResetSessionInLobby}
      onSelectPackage={handleSelectPackage}
      onImportPackage={handleImportPackage}
      onPromoteTempPackage={handlePromoteTempPackage}
      onDeletePackage={handleDeletePackage}
    />
  );
}
