'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid2X2,
  Pause,
  Play,
  Send,
  X,
} from 'lucide-react';
import {
  ExamPackage,
  ExamSession,
  FontSizePreference,
  OPTION_KEYS,
  OptionKey,
  SubtestKey,
} from '@/lib/cat/types';
import { formatDurationClock } from '@/lib/cat/scoring';
import {
  OPTION_TEXT_SIZE_CLASS,
  QUESTION_TEXT_SIZE_CLASS,
  QuestionTable,
  SafeMathText,
} from './QuestionContent';

interface ExamViewProps {
  examPackage: ExamPackage;
  session: ExamSession;
  fontSize: FontSizePreference;
  onChangeFontSize: (size: FontSizePreference) => void;
  onUpdateSession: (updater: (prev: ExamSession) => ExamSession) => void;
  onFinishExam: (autoSubmitted: boolean) => void;
  onReturnToLobby: () => void;
}

export function ExamView({
  examPackage,
  session,
  fontSize,
  onChangeFontSize,
  onUpdateSession,
  onFinishExam,
  onReturnToLobby,
}: ExamViewProps) {
  const [navFilter, setNavFilter] = useState<'ALL' | SubtestKey>('ALL');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const autoSubmitTriggeredRef = useRef(false);

  const totalQuestions = examPackage.flatQuestions.length;
  const safeIndex = Math.min(Math.max(0, session.currentIndex), Math.max(0, totalQuestions - 1));
  const currentQuestion = examPackage.flatQuestions[safeIndex];
  const currentQKey = currentQuestion ? String(currentQuestion.id) : '';
  const selectedOption = currentQKey ? session.answers[currentQKey] : undefined;
  const isCurrentFlagged = currentQKey ? Boolean(session.flagged[currentQKey]) : false;

  const answeredCount = useMemo(
    () =>
      examPackage.flatQuestions.reduce(
        (acc, q) => acc + (session.answers[String(q.id)] ? 1 : 0),
        0
      ),
    [examPackage.flatQuestions, session.answers]
  );

  const flaggedCount = useMemo(
    () =>
      examPackage.flatQuestions.reduce(
        (acc, q) => acc + (session.flagged[String(q.id)] ? 1 : 0),
        0
      ),
    [examPackage.flatQuestions, session.flagged]
  );

  const emptyCount = totalQuestions - answeredCount;
  const isTimeCritical = session.remainingSeconds < 300; // < 5 minutes

  // Countdown timer — pauses only in practice mode when paused
  useEffect(() => {
    if (session.status !== 'in_progress') return;
    if (session.mode === 'practice' && isPaused) return;

    const intervalId = window.setInterval(() => {
      onUpdateSession((prev) => {
        if (prev.status !== 'in_progress') return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - 1);
        const nextElapsed = prev.elapsedSeconds + 1;
        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedSeconds: nextElapsed,
        };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [session.status, session.mode, isPaused, onUpdateSession]);

  // Auto-submit when remainingSeconds hits 0
  useEffect(() => {
    if (
      session.status === 'in_progress' &&
      session.remainingSeconds <= 0 &&
      !autoSubmitTriggeredRef.current
    ) {
      autoSubmitTriggeredRef.current = true;
      onFinishExam(true);
    }
  }, [session.status, session.remainingSeconds, onFinishExam]);

  const handleSelectOption = useCallback(
    (opt: OptionKey) => {
      if (!currentQuestion) return;
      const qKey = String(currentQuestion.id);
      onUpdateSession((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [qKey]: opt,
        },
      }));
    },
    [currentQuestion, onUpdateSession]
  );

  const handleClearOption = useCallback(() => {
    if (!currentQuestion) return;
    const qKey = String(currentQuestion.id);
    onUpdateSession((prev) => {
      if (!prev.answers[qKey]) return prev;
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[qKey];
      return {
        ...prev,
        answers: nextAnswers,
      };
    });
  }, [currentQuestion, onUpdateSession]);

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    const qKey = String(currentQuestion.id);
    onUpdateSession((prev) => {
      const nextFlagged = { ...prev.flagged };
      if (nextFlagged[qKey]) {
        delete nextFlagged[qKey];
      } else {
        nextFlagged[qKey] = true;
      }
      return {
        ...prev,
        flagged: nextFlagged,
      };
    });
  }, [currentQuestion, onUpdateSession]);

  const handleJumpTo = useCallback(
    (index: number) => {
      const bounded = Math.min(Math.max(0, index), totalQuestions - 1);
      onUpdateSession((prev) => ({
        ...prev,
        currentIndex: bounded,
      }));
      setMobileNavOpen(false);
    },
    [totalQuestions, onUpdateSession]
  );

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      handleJumpTo(safeIndex - 1);
    }
  }, [safeIndex, handleJumpTo]);

  const handleSaveAndNext = useCallback(() => {
    if (safeIndex < totalQuestions - 1) {
      handleJumpTo(safeIndex + 1);
    } else {
      setShowConfirmModal(true);
    }
  }, [safeIndex, totalQuestions, handleJumpTo]);

  const handleJumpFirstEmpty = useCallback(() => {
    const firstEmptyIdx = examPackage.flatQuestions.findIndex(
      (q) => !session.answers[String(q.id)]
    );
    if (firstEmptyIdx !== -1) {
      setShowConfirmModal(false);
      handleJumpTo(firstEmptyIdx);
    }
  }, [examPackage.flatQuestions, session.answers, handleJumpTo]);

  // Keyboard shortcuts: A-E select option, ArrowLeft/ArrowRight navigate, R toggle flag, Enter next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showConfirmModal || isPaused || mobileNavOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const upper = e.key.toUpperCase();
      if ((OPTION_KEYS as string[]).includes(upper)) {
        e.preventDefault();
        handleSelectOption(upper as OptionKey);
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (safeIndex < totalQuestions - 1) {
          handleJumpTo(safeIndex + 1);
        }
        return;
      }

      if (upper === 'R') {
        e.preventDefault();
        handleToggleFlag();
        return;
      }

      if (e.key === 'Enter' && tag !== 'button') {
        e.preventDefault();
        handleSaveAndNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showConfirmModal,
    isPaused,
    mobileNavOpen,
    safeIndex,
    totalQuestions,
    handleSelectOption,
    handlePrev,
    handleJumpTo,
    handleToggleFlag,
    handleSaveAndNext,
  ]);

  const filteredGridIndices = useMemo(() => {
    return examPackage.flatQuestions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => navFilter === 'ALL' || q.subtest === navFilter);
  }, [examPackage.flatQuestions, navFilter]);

  if (!currentQuestion) {
    return null;
  }

  const renderNavigationGridContent = () => (
    <div className="flex flex-col">
      {/* Subtest Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-1">
        <button
          type="button"
          onClick={() => setNavFilter('ALL')}
          className={`flex-1 rounded px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            navFilter === 'ALL'
              ? 'bg-[#102A54] text-white'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Semua ({totalQuestions})
        </button>
        {examPackage.availableSections.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setNavFilter(sec)}
            className={`flex-1 rounded px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              navFilter === sec
                ? 'bg-[#102A54] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {sec} ({examPackage.sections[sec].length})
          </button>
        ))}
      </div>

      {/* Color-Coded + Dual-Coded Legend */}
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-b border-[#E2E8F0] pb-3 text-[11.5px] text-[#334155]">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#102A54]" aria-hidden="true" />
          <span>Aktif</span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          <span
            className="inline-block h-3 w-3 rounded-sm border border-[#059669] bg-[#ECFDF5]"
            aria-hidden="true"
          />
          <span>Terjawab ({answeredCount})</span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          <span
            className="inline-block h-3 w-3 rounded-sm border border-[#D97706] bg-[#FEF3C7]"
            aria-hidden="true"
          />
          <span>Ragu-ragu ({flaggedCount})</span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          <span
            className="inline-block h-3 w-3 rounded-sm border border-[#CBD5E1] bg-white"
            aria-hidden="true"
          />
          <span>Kosong ({emptyCount})</span>
        </div>
      </div>

      {/* Number Grid */}
      <div className="mt-3 max-h-[54vh] overflow-y-auto pr-1 lg:max-h-[calc(100vh-310px)]">
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
          {filteredGridIndices.map(({ q, idx }) => {
            const qKey = String(q.id);
            const isActive = idx === safeIndex;
            const isAnswered = Boolean(session.answers[qKey]);
            const isFlag = Boolean(session.flagged[qKey]);

            let cellStyle =
              'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#64748B]';
            let statusDesc = 'belum dijawab';

            if (isActive) {
              cellStyle =
                'border-[#102A54] bg-[#102A54] text-white ring-2 ring-[#1D4ED8]/40';
              statusDesc = isFlag
                ? 'aktif, ragu-ragu'
                : isAnswered
                  ? 'aktif, terjawab'
                  : 'aktif, belum dijawab';
            } else if (isFlag) {
              cellStyle =
                'border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]';
              statusDesc = isAnswered ? 'terjawab, ragu-ragu' : 'ragu-ragu, belum dijawab';
            } else if (isAnswered) {
              cellStyle =
                'border-[#059669] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]';
              statusDesc = 'terjawab';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleJumpTo(idx)}
                aria-label={`Soal nomor ${q.id}, ${q.subtest}, ${statusDesc}`}
                aria-current={isActive ? 'step' : undefined}
                className={`relative flex h-10 items-center justify-center rounded border font-mono text-xs font-semibold tabular-nums transition-colors ${cellStyle}`}
              >
                <span>{q.id}</span>
                {isFlag && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0.5 right-0.5 text-[9px] font-bold leading-none ${
                      isActive ? 'text-[#FDE68A]' : 'text-[#B45309]'
                    }`}
                  >
                    ?
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Sticky Exam Header — compact height (56px) */}
      <header className="sticky top-0 z-30 border-b border-[#CBD5E1] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
          {/* Left: Package Title */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onReturnToLobby}
              title="Kembali ke Lobby (progres tersimpan otomatis)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#334155] hover:border-[#102A54] hover:text-[#102A54] transition-colors"
              aria-label="Kembali ke Lobby"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#102A54] max-w-[140px] sm:max-w-[260px] lg:max-w-[360px]">
                {examPackage.title}
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#475569] tabular-nums">
                <span>{session.mode === 'strict' ? 'Mode Ujian Ketat' : 'Mode Latihan'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Terjawab {answeredCount}/{totalQuestions}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Countdown Timer */}
          <div
            role="timer"
            aria-live="off"
            className={`flex shrink-0 items-center gap-2 rounded-md border px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums sm:px-3.5 ${
              isTimeCritical
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]'
            }`}
          >
            <Clock
              className={`h-4 w-4 shrink-0 ${isTimeCritical ? 'text-[#B91C1C]' : 'text-[#102A54]'}`}
              aria-hidden="true"
            />
            <span>{formatDurationClock(session.remainingSeconds)}</span>
            {isTimeCritical && (
              <span className="hidden md:inline font-sans text-[11px] font-semibold text-[#B91C1C]">
                &lt; 5 mnt
              </span>
            )}
          </div>

          {/* Right: Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Font size switcher (desktop/tablet) */}
            <div
              className="hidden md:inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-0.5"
              role="group"
              aria-label="Ukuran teks soal"
            >
              {(
                [
                  { id: 'sm', label: 'A-' },
                  { id: 'md', label: 'A' },
                  { id: 'lg', label: 'A+' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFontSize(opt.id)}
                  aria-pressed={fontSize === opt.id}
                  className={`rounded px-2 py-1 text-xs font-semibold transition-colors ${
                    fontSize === opt.id
                      ? 'bg-[#102A54] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Pause button ONLY in Practice Mode */}
            {session.mode === 'practice' && (
              <button
                type="button"
                onClick={() => setIsPaused(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#102A54] hover:text-[#102A54] transition-colors whitespace-nowrap"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Jeda</span>
              </button>
            )}

            {/* Mobile Grid Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] lg:hidden whitespace-nowrap"
              aria-label="Buka navigasi nomor soal"
            >
              <Grid2X2 className="h-4 w-4 text-[#102A54]" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {answeredCount}/{totalQuestions}
              </span>
            </button>

            {/* Finish Button */}
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] transition-colors whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Selesai Ujian</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column CAT Layout */}
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Question Stage (8 cols) */}
          <section
            aria-label="Area soal ujian"
            className="rounded-lg border border-[#CBD5E1] bg-white p-4 sm:p-6 lg:col-span-8"
          >
            {/* Question Header Metadata (Zero-pill discipline) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#475569]">
                <span className="font-bold text-[#102A54]">{currentQuestion.subtest}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.submateri}</span>
                {isCurrentFlagged && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      Ditandai Ragu-Ragu
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Mobile font size selector */}
                <div
                  className="inline-flex md:hidden items-center rounded border border-[#CBD5E1] bg-[#F8FAFC] p-0.5"
                  role="group"
                  aria-label="Ukuran teks"
                >
                  {(
                    [
                      { id: 'sm', label: 'A-' },
                      { id: 'md', label: 'A' },
                      { id: 'lg', label: 'A+' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeFontSize(opt.id)}
                      className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                        fontSize === opt.id ? 'bg-[#102A54] text-white' : 'text-[#475569]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <span className="font-mono text-xs font-semibold text-[#334155] tabular-nums">
                  Soal No. {currentQuestion.id}{' '}
                  <span className="font-normal text-[#64748B]">
                    ({safeIndex + 1}/{totalQuestions})
                  </span>
                </span>
              </div>
            </div>

            {/* Question Body */}
            <div className={`mt-5 text-[#0F172A] ${QUESTION_TEXT_SIZE_CLASS[fontSize]}`}>
              <SafeMathText text={currentQuestion.question} />
            </div>

            {/* Optional HTML Table */}
            {currentQuestion.table && <QuestionTable table={currentQuestion.table} />}

            {/* Options A-E — Full Clickable Box */}
            <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
              {OPTION_KEYS.map((optKey) => {
                const isSelected = selectedOption === optKey;
                return (
                  <button
                    key={optKey}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(optKey)}
                    className={`flex w-full items-start gap-3.5 rounded-md border p-3.5 text-left transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                      isSelected
                        ? 'border-[#102A54] bg-[#EFF6FF] text-[#0F172A]'
                        : 'border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#64748B] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold transition-colors ${
                        isSelected
                          ? 'border-[#102A54] bg-[#102A54] text-white'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      {optKey}
                    </span>
                    <span className={`flex-1 ${OPTION_TEXT_SIZE_CLASS[fontSize]}`}>
                      <SafeMathText text={currentQuestion.options[optKey]} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clear selection link if answered */}
            <div className="mt-3 flex min-h-[24px] items-center justify-between text-xs">
              <span className="text-[#64748B]">
                {selectedOption
                  ? `Pilihan tersimpan otomatis: Opsi ${selectedOption}`
                  : 'Belum ada jawaban dipilih untuk soal ini.'}
              </span>
              {selectedOption && (
                <button
                  type="button"
                  onClick={handleClearOption}
                  className="font-medium text-[#64748B] underline underline-offset-2 hover:text-[#B91C1C] transition-colors"
                >
                  Kosongkan pilihan
                </button>
              )}
            </div>

            {/* Action Bar: Sebelumnya | Tandai Ragu-Ragu | Simpan & Lanjutkan */}
            <div className="mt-5 flex flex-col gap-2.5 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handlePrev}
                disabled={safeIndex === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:border-[#102A54] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={handleToggleFlag}
                aria-pressed={isCurrentFlagged}
                className={`inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isCurrentFlagged
                    ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#D97706] hover:text-[#92400E]'
                }`}
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                {isCurrentFlagged ? 'Hapus Ragu-Ragu' : 'Tandai Ragu-Ragu'}
              </button>

              <button
                type="button"
                onClick={handleSaveAndNext}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#102A54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                {safeIndex < totalQuestions - 1 ? (
                  <>
                    Simpan &amp; Lanjutkan
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Simpan &amp; Selesai
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>

            {/* Subtle Desktop Keyboard Hint */}
            <div className="mt-4 hidden lg:flex items-center justify-between border-t border-[#F1F5F9] pt-3 text-[11px] text-[#64748B]">
              <span>
                Pintasan: <kbd className="font-mono font-semibold text-[#334155]">A–E</kbd> pilih opsi ·{' '}
                <kbd className="font-mono font-semibold text-[#334155]">←/→</kbd> pindah soal ·{' '}
                <kbd className="font-mono font-semibold text-[#334155]">R</kbd> ragu-ragu ·{' '}
                <kbd className="font-mono font-semibold text-[#334155]">Enter</kbd> lanjutkan
              </span>
              <span>Auto-save aktif</span>
            </div>
          </section>

          {/* Right: Desktop Navigation Grid Sidebar (4 cols) */}
          <aside
            aria-label="Panel navigasi nomor soal"
            className="hidden lg:block lg:col-span-4 sticky top-20 rounded-lg border border-[#CBD5E1] bg-white p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">Navigasi Soal</h2>
              <span className="font-mono text-xs font-semibold text-[#102A54] tabular-nums">
                {answeredCount}/{totalQuestions} terjawab
              </span>
            </div>
            {renderNavigationGridContent()}
          </aside>
        </div>
      </main>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Nomor Soal"
        >
          <div className="flex h-full w-full max-w-sm flex-col bg-white p-4 shadow-lg">
            <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Navigasi Soal</h2>
                <p className="text-xs text-[#475569] tabular-nums">
                  {answeredCount} terjawab · {flaggedCount} ragu · {emptyCount} kosong
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Tutup panel navigasi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavigationGridContent()}</div>
          </div>
        </div>
      )}

      {/* Practice Mode Pause Overlay (hides question while paused) */}
      {session.mode === 'practice' && isPaused && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ujian dijeda"
        >
          <div className="w-full max-w-md rounded-lg border border-[#CBD5E1] bg-white p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#EFF6FF] text-[#102A54]">
              <Pause className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">Simulasi Dijeda (Mode Latihan)</h2>
            <p className="mt-1.5 text-sm text-[#475569]">
              Timer berhenti sementara dan soal disembunyikan untuk menjaga kejujuran simulasi.
            </p>
            <div className="mt-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-3 font-mono text-xl font-bold text-[#102A54] tabular-nums">
              Sisa Waktu: {formatDurationClock(session.remainingSeconds)}
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#102A54] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#334155] hover:text-[#0F172A] transition-colors"
              >
                Simpan &amp; ke Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Finish Exam Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-finish-title"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#CBD5E1] bg-white p-6">
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${
                  emptyCount > 0 || flaggedCount > 0
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#EFF6FF] text-[#102A54]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="confirm-finish-title" className="text-lg font-bold text-[#0F172A]">
                  Konfirmasi Selesai Ujian
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  {emptyCount > 0
                    ? `Masih terdapat ${emptyCount} soal yang belum dijawab (bernilai 0 jika dikosongkan). Apakah Anda yakin ingin mengakhiri ujian sekarang?`
                    : flaggedCount > 0
                      ? `Seluruh soal sudah terisi, tetapi masih ada ${flaggedCount} soal yang ditandai ragu-ragu. Yakin ingin menyelesaikan ujian?`
                      : 'Seluruh soal telah dijawab. Akhiri ujian sekarang untuk menghitung skor dan membuka Error Log pembahasan?'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center">
              <div>
                <div className="text-xs text-[#475569]">Terjawab</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#047857] tabular-nums">
                  {answeredCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Ragu-Ragu</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#B45309] tabular-nums">
                  {flaggedCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Kosong</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#B91C1C] tabular-nums">
                  {emptyCount}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#334155] hover:border-[#94A3B8] hover:text-[#0F172A] transition-colors"
              >
                Kembali ke Ujian
              </button>

              {emptyCount > 0 && (
                <button
                  type="button"
                  onClick={handleJumpFirstEmpty}
                  className="inline-flex items-center justify-center rounded-md border border-[#102A54] bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#102A54] hover:bg-[#DBEAFE] transition-colors"
                >
                  Ke Soal Kosong Pertama
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  onFinishExam(false);
                }}
                className="inline-flex items-center justify-center rounded-md bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#991B1B] transition-colors"
              >
                Ya, Selesai &amp; Nilai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
