'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Flag,
  FolderSync,
  Info,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  ErrorLogFilter,
  ExamPackage,
  ExamSession,
  FontSizePreference,
  OPTION_KEYS,
} from '@/lib/cat/types';
import {
  buildErrorLogTextExport,
  evaluateExam,
  filterErrorLogItems,
  formatDurationClock,
  formatDurationReadable,
  triggerTextDownload,
} from '@/lib/cat/scoring';
import {
  QUESTION_TEXT_SIZE_CLASS,
  QuestionTable,
  SafeMathText,
} from './QuestionContent';

interface ResultsViewProps {
  examPackage: ExamPackage;
  session: ExamSession;
  fontSize: FontSizePreference;
  onResetAndRetry: () => void;
  onSwitchJsonPackage: () => void;
}

export function ResultsView({
  examPackage,
  session,
  fontSize,
  onResetAndRetry,
  onSwitchJsonPackage,
}: ResultsViewProps) {
  const [activeFilter, setActiveFilter] = useState<ErrorLogFilter>('all');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const result = useMemo(
    () => evaluateExam(examPackage, session),
    [examPackage, session]
  );

  const filteredItems = useMemo(
    () => filterErrorLogItems(result.items, activeFilter),
    [result.items, activeFilter]
  );

  const failedSubtests = useMemo(
    () => result.subtests.filter((s) => !s.passedPg).map((s) => s.subtest),
    [result.subtests]
  );

  const handleExportText = () => {
    const content = buildErrorLogTextExport(
      examPackage,
      session,
      result,
      activeFilter,
      filteredItems
    );
    const safeSlug = examPackage.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const filename = `hasil-cat-${safeSlug || 'skd-2026'}-${activeFilter}.txt`;
    triggerTextDownload(filename, content);
    setExportNotice(`Berkas "${filename}" berhasil diunduh.`);
    window.setTimeout(() => setExportNotice(null), 4000);
  };

  const filterTabs: { id: ErrorLogFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: result.totalQuestions },
    { id: 'wrong_twk_tiu', label: 'Salah TWK/TIU', count: result.wrongTwkTiuCount },
    { id: 'tkp_lt_5', label: 'TKP < 5', count: result.tkpLessThanFiveCount },
    { id: 'flagged', label: 'Ragu-ragu', count: result.flaggedCount },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-[#CBD5E1] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onSwitchJsonPackage}
            className="text-base font-bold tracking-tight text-[#102A54] whitespace-nowrap shrink-0 sm:text-lg"
          >
            CAT BKN SKD 2026
          </button>

          <nav
            aria-label="Navigasi Hasil"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
          >
            <a
              href="#ringkasan-skor"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan Skor
            </a>
            <a
              href="#rincian-subtes"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Rincian Subtes
            </a>
            <a
              href="#error-log"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Error Log
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onResetAndRetry}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset &amp; Ulangi
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Auto-submit Banner */}
        {session.autoSubmitted && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-medium text-[#92400E]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            <span>
              Waktu ujian telah habis (00:00). Jawaban terakhir Anda disimpan dan dinilai otomatis.
            </span>
          </div>
        )}

        {/* Verdict & Summary Section */}
        <section
          id="ringkasan-skor"
          className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#475569]">
                <span>Hasil Simulasi SKD</span>
                <span aria-hidden="true">·</span>
                <span>{examPackage.acuanRegulasi}</span>
                <span aria-hidden="true">·</span>
                <span>{session.mode === 'strict' ? 'Mode Ujian Ketat' : 'Mode Latihan'}</span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] text-balance">
                {examPackage.title}
              </h1>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportText}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#102A54] bg-white px-3.5 py-2 text-xs font-semibold text-[#102A54] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Ekspor Error Log (.txt)
              </button>
              <button
                type="button"
                onClick={onResetAndRetry}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#102A54] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset &amp; Ulangi
              </button>
              <button
                type="button"
                onClick={onSwitchJsonPackage}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:border-[#102A54] hover:text-[#102A54] transition-colors whitespace-nowrap"
              >
                <FolderSync className="h-3.5 w-3.5" aria-hidden="true" />
                Ganti Paket JSON
              </button>
            </div>
          </div>

          {exportNotice && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#065F46]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{exportNotice}</span>
            </div>
          )}

          {/* Conjunctive PG Verdict OR Partial Practice Mode Notice */}
          <div className="mt-5">
            {result.isFullStandard ? (
              result.overallPassedPg ? (
                <div className="flex items-start gap-3 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-[#065F46]">
                      LULUS PASSING GRADE (Evaluasi Konjungtif)
                    </div>
                    <p className="mt-0.5 text-xs text-[#047857]">
                      Seluruh subtes (TWK, TIU, dan TKP) memenuhi nilai ambang batas resmi KepmenPANRB 674/2026.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-[#991B1B]">
                      TIDAK LULUS PASSING GRADE (Evaluasi Konjungtif)
                    </div>
                    <p className="mt-0.5 text-xs text-[#B91C1C]">
                      Subtes belum memenuhi nilai ambang batas:{' '}
                      <span className="font-semibold">{failedSubtests.join(', ')}</span>. Evaluasi kelulusan SKD mensyaratkan seluruh subtes lolos PG.
                    </p>
                  </div>
                </div>
              )
            ) : (
              <div className="flex items-start gap-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-4">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold text-[#92400E]">
                    MODE LATIHAN PARSIAL ({result.totalQuestions} Soal Aktif)
                  </div>
                  <p className="mt-0.5 text-xs text-[#92400E]">
                    Paket JSON tidak memuat komposisi penuh 110 soal (TWK 30, TIU 35, TKP 45), sehingga status kelulusan PG konjungtif tidak ditetapkan. Skor dihitung akurat berdasarkan bobot opsi pada soal yang tersedia.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 4-Column KPI Strip */}
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#475569]">Skor Total</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {result.totalScore}
                <span className="ml-1 text-sm font-normal text-[#64748B]">
                  / {result.maxTotalScore}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#475569] tabular-nums">
                {result.answeredCount} dari {result.totalQuestions} soal terjawab
              </div>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#475569]">
                Jarak ke Target Aman ({result.targetAman})
              </div>
              <div
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                  result.gapToTarget >= 0 ? 'text-[#047857]' : 'text-[#102A54]'
                }`}
              >
                {result.gapToTarget >= 0 ? `+${result.gapToTarget}` : result.gapToTarget}
              </div>
              <div className="mt-1 text-xs text-[#475569]">
                {result.gapToTarget >= 0
                  ? 'Target Aman tercapai'
                  : `Kurang ${Math.abs(result.gapToTarget)} poin menuju ${result.targetAman}`}
              </div>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#475569]">Jumlah Kosong</div>
              <div
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                  result.emptyCount > 0 ? 'text-[#B91C1C]' : 'text-[#047857]'
                }`}
              >
                {result.emptyCount}
              </div>
              <div className="mt-1 text-xs text-[#475569] tabular-nums">
                Ragu-ragu: {result.flaggedCount} soal
              </div>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#475569]">Total Waktu</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                {formatDurationClock(result.elapsedSeconds)}
              </div>
              <div className="mt-1 text-xs text-[#475569]">
                {formatDurationReadable(result.elapsedSeconds)}
              </div>
            </div>
          </div>
        </section>

        {/* Subtest Score Breakdown Table */}
        <section
          id="rincian-subtes"
          className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
        >
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Rincian Nilai per Subtes
          </h2>

          <div className="mt-4 overflow-x-auto rounded-md border border-[#CBD5E1]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9] text-xs font-semibold text-[#334155]">
                  <th scope="col" className="px-4 py-3">Subtes</th>
                  <th scope="col" className="px-4 py-3">Skor Diperoleh</th>
                  <th scope="col" className="px-4 py-3">Passing Grade</th>
                  <th scope="col" className="px-4 py-3">Detail Pengerjaan</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {result.subtests.map((sub) => (
                  <tr key={sub.subtest} className="bg-white">
                    <td className="px-4 py-3">
                      <span className="font-bold text-[#0F172A]">{sub.subtest}</span>
                      <span className="ml-2 text-xs text-[#64748B]">{sub.label}</span>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#0F172A] tabular-nums">
                      {sub.earnedScore}{' '}
                      <span className="text-xs font-normal text-[#64748B]">
                        / {sub.maxScore}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#334155] tabular-nums">
                      ≥ {sub.passingGrade}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569] tabular-nums">
                      {sub.subtest === 'TKP' ? (
                        <span>
                          Skor 5: <strong className="text-[#0F172A]">{sub.tkpOptimalCount}</strong> ·
                          Skor &lt; 5:{' '}
                          <strong className="text-[#0F172A]">{sub.tkpSuboptimalCount}</strong> ·
                          Kosong: <strong className="text-[#0F172A]">{sub.emptyCount}</strong>
                        </span>
                      ) : (
                        <span>
                          Benar: <strong className="text-[#047857]">{sub.correctCount}</strong> ·
                          Salah:{' '}
                          <strong className="text-[#B91C1C]">
                            {sub.questionCount - sub.correctCount - sub.emptyCount}
                          </strong>{' '}
                          · Kosong: <strong className="text-[#0F172A]">{sub.emptyCount}</strong>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!sub.isSubtestComplete ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                          <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          Parsial ({sub.questionCount}/{sub.standardCount})
                        </span>
                      ) : sub.passedPg ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Lulus PG
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Di Bawah PG (-{sub.passingGrade - sub.earnedScore})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Error Log & Pembahasan */}
        <section
          id="error-log"
          className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                Error Log &amp; Pembahasan Soal
              </h2>
              <p className="mt-0.5 text-sm text-[#475569]">
                Tinjau jawaban Anda dibandingkan kunci atau bobot opsi 1–5 beserta pembahasannya.
              </p>
            </div>

            {/* Interactive Filter Tabs */}
            <div
              className="flex flex-wrap items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-1"
              role="tablist"
              aria-label="Filter Error Log"
            >
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === tab.id}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    activeFilter === tab.id
                      ? 'bg-[#102A54] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="mt-6 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#047857]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[#0F172A]">
                Tidak ada soal pada kategori filter ini.
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Pilih filter lain di atas untuk melihat rincian soal lainnya.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#CBD5E1]">
              {filteredItems.map((item) => {
                const q = item.question;
                const isTkp = q.subtest === 'TKP';

                let statusColor = 'text-[#047857]';
                let statusLabel = isTkp ? 'Skor Optimal (5)' : 'Benar';
                if (item.isEmpty) {
                  statusColor = 'text-[#B91C1C]';
                  statusLabel = 'Kosong (0)';
                } else if (isTkp && item.earnedScore < q.maxScore) {
                  statusColor = 'text-[#B45309]';
                  statusLabel = `Kurang Optimal (${item.earnedScore}/${q.maxScore})`;
                } else if (!isTkp && !item.isCorrect) {
                  statusColor = 'text-[#B91C1C]';
                  statusLabel = 'Salah (0)';
                }

                return (
                  <article key={q.id} className="py-6 first:pt-2 last:pb-2">
                    {/* Metadata Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#475569]">
                        <span className="font-mono font-bold text-[#102A54]">Soal #{q.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0F172A]">{q.subtest}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.submateri}</span>
                        {item.isFlagged && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#B45309]">
                              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                              Ragu-ragu
                            </span>
                          </>
                        )}
                      </div>

                      <div className={`font-mono text-xs font-bold tabular-nums ${statusColor}`}>
                        {statusLabel} · +{item.earnedScore}/{item.maxScore} poin
                      </div>
                    </div>

                    {/* Question Text & Table */}
                    <div className={`mt-3 text-[#0F172A] ${QUESTION_TEXT_SIZE_CLASS[fontSize]}`}>
                      <SafeMathText text={q.question} />
                    </div>
                    {q.table && <QuestionTable table={q.table} />}

                    {/* Options with User Answer + Key / TKP Weights */}
                    <div className="mt-4 space-y-2">
                      {OPTION_KEYS.map((optKey) => {
                        const isUserChoice = item.userAnswer === optKey;
                        const weight = q.optionScores ? q.optionScores[optKey] : undefined;
                        const isKey = q.optionScores
                          ? weight === q.maxScore
                          : q.answerKey === optKey;

                        let rowClass = 'border-[#E2E8F0] bg-white text-[#334155]';
                        if (isUserChoice && isKey) {
                          rowClass = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                        } else if (isUserChoice && !isKey) {
                          rowClass = isTkp
                            ? 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'
                            : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                        } else if (isKey) {
                          rowClass = 'border-[#059669] bg-[#F0FDF4] text-[#065F46]';
                        }

                        return (
                          <div
                            key={optKey}
                            className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm ${rowClass}`}
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="mt-0.5 font-mono text-xs font-bold">{optKey}.</span>
                              <div className="flex-1">
                                <SafeMathText text={q.options[optKey]} />
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-xs font-semibold tabular-nums">
                              {isUserChoice && (
                                <span className="underline underline-offset-2">Jawaban Anda</span>
                              )}
                              {q.optionScores ? (
                                <span className="font-mono">
                                  Bobot {weight}
                                  {isKey ? ' (Tertinggi)' : ''}
                                </span>
                              ) : isKey ? (
                                <span>Kunci Benar</span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* User Answer Summary if Empty */}
                    {item.isEmpty && (
                      <p className="mt-2.5 text-xs font-semibold text-[#B91C1C]">
                        Jawaban Anda: Tidak dijawab (Kosong, skor 0).
                      </p>
                    )}

                    {/* Explanation */}
                    <div className="mt-3.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-sm text-[#1E293B]">
                      <div className="text-xs font-bold text-[#102A54]">Pembahasan</div>
                      <div className="mt-1 leading-relaxed">
                        <SafeMathText text={q.explanation} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
