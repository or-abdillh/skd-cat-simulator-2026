'use client';

import React from 'react';
import {
  ArrowRight,
  Clock,
  FileCheck2,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ExamMode,
  ExamPackage,
  ExamSession,
  SUBTEST_LABELS,
  SUBTEST_ORDER,
  SubtestKey,
} from '@/lib/cat/types';
import { formatDurationClock } from '@/lib/cat/scoring';
import {
  ImportPackageOptions,
  ImportPackageResponse,
  JsonPackagePanel,
} from './JsonPackagePanel';
import { JsonGuideSection } from './JsonGuideSection';

interface LobbyViewProps {
  activePackage: ExamPackage;
  allPackages: ExamPackage[];
  savedCustomCount: number;
  activeSession: ExamSession | null;
  sessionProgressByPkg: Record<
    string,
    { status: 'in_progress' | 'completed'; answered: number; total: number } | undefined
  >;
  selectedMode: ExamMode;
  onChangeMode: (mode: ExamMode) => void;
  onStartExam: (startSubtest: SubtestKey) => void;
  onResumeSession: () => void;
  onViewCompletedResult: () => void;
  onResetSession: () => void;
  onSelectPackage: (packageId: string) => void;
  onImportPackage: (
    rawJson: unknown,
    sourceName: string | undefined,
    options: ImportPackageOptions
  ) => ImportPackageResponse;
  onPromoteTempPackage: (
    packageId: string,
    replaceOldest: boolean
  ) => ImportPackageResponse;
  onDeletePackage: (packageId: string) => void;
}

export function LobbyView({
  activePackage,
  allPackages,
  savedCustomCount,
  activeSession,
  sessionProgressByPkg,
  selectedMode,
  onChangeMode,
  onStartExam,
  onResumeSession,
  onViewCompletedResult,
  onResetSession,
  onSelectPackage,
  onImportPackage,
  onPromoteTempPackage,
  onDeletePackage,
}: LobbyViewProps) {
  const hasTkp = activePackage.availableSections.includes('TKP');
  const priorityStartSubtest: SubtestKey = hasTkp ? 'TKP' : activePackage.availableSections[0];
  const secondarySubtests = activePackage.availableSections.filter(
    (sec) => sec !== priorityStartSubtest
  );

  const inProgressSession = activeSession?.status === 'in_progress' ? activeSession : null;
  const completedSession = activeSession?.status === 'completed' ? activeSession : null;

  const answeredInProgress = inProgressSession
    ? Object.keys(inProgressSession.answers).length
    : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-[#CBD5E1] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#ringkasan-paket"
            className="text-base font-bold tracking-tight text-[#102A54] whitespace-nowrap shrink-0 sm:text-lg"
          >
            CAT BKN SKD 2026
          </a>

          <nav
            aria-label="Navigasi Lobby"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
          >
            <a
              href="#ringkasan-paket"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan Paket
            </a>
            <a
              href="#passing-grade"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Passing Grade
            </a>
            <a
              href="#sumber-paket-json"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Sumber JSON
            </a>
            <a
              href="#panduan-format-json"
              className="hover:text-[#102A54] transition-colors whitespace-nowrap shrink-0"
            >
              Panduan &amp; Prompt AI
            </a>
          </nav>

          <div className="shrink-0">
            {inProgressSession ? (
              <button
                type="button"
                onClick={onResumeSession}
                className="inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
              >
                Lanjutkan Sesi
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStartExam(priorityStartSubtest)}
                className="inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
              >
                Mulai dari {priorityStartSubtest}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Resume In-Progress Banner */}
        {inProgressSession && (
          <section
            aria-label="Lanjutkan sesi sebelumnya"
            className="flex flex-col gap-4 rounded-lg border border-[#93C5FD] bg-[#EFF6FF] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8]">
                Sesi Tersimpan Ditemukan · {inProgressSession.mode === 'strict' ? 'Mode Ujian Ketat' : 'Mode Latihan'}
              </p>
              <h2 className="mt-1 text-base font-bold text-[#102A54]">
                Lanjutkan Sesi Sebelumnya untuk Paket Ini
              </h2>
              <p className="mt-1 text-sm text-[#334155] tabular-nums">
                Terjawab{' '}
                <span className="font-mono font-semibold text-[#0F172A]">
                  {answeredInProgress}/{activePackage.totalQuestions}
                </span>{' '}
                soal · Sisa waktu{' '}
                <span className="font-mono font-semibold text-[#0F172A]">
                  {formatDurationClock(inProgressSession.remainingSeconds)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onResumeSession}
                className="inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Lanjutkan Sesi Sebelumnya
              </button>
              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#334155] hover:border-[#94A3B8] hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Sesi
              </button>
            </div>
          </section>
        )}

        {/* Completed Session Quick Link */}
        {completedSession && (
          <section
            aria-label="Hasil sesi sebelumnya"
            className="flex flex-col gap-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="text-sm text-[#065F46]">
              <span className="font-semibold">Sesi terakhir pada paket ini telah selesai</span>
              {completedSession.completedAt && (
                <span className="ml-1.5 text-[#047857]">
                  ({new Date(completedSession.completedAt).toLocaleString('id-ID')})
                </span>
              )}
              . Anda dapat meninjau kembali Error Log atau memulai simulasi baru.
            </div>
            <button
              type="button"
              onClick={onViewCompletedResult}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#047857] bg-white px-3.5 py-2 text-xs font-semibold text-[#047857] hover:bg-[#047857] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              Lihat Hasil &amp; Error Log Terakhir
            </button>
          </section>
        )}

        {/* Hero / Active Package Overview + Start Panel */}
        <section
          id="ringkasan-paket"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch"
        >
          {/* Left: Package Info & Composition */}
          <div className="flex flex-col justify-between rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#475569]">
                <span>Simulator Resmi SKD CPNS</span>
                <span aria-hidden="true">·</span>
                <span>{activePackage.acuanRegulasi}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#102A54]">
                  {activePackage.isFullStandard ? 'Paket Utuh' : 'Mode Latihan Parsial'}
                </span>
              </div>

              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl text-balance">
                {activePackage.title}
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Antarmuka ujian datar berfokus tinggi dengan penyimpanan otomatis per paket, dukungan soal tabel dan notasi matematika, serta evaluasi Error Log berbasis bobot skor langsung dari JSON aktif.
              </p>

              {/* Dynamic Composition Strip */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-[#E2E8F0] pt-5">
                <div>
                  <div className="text-xs font-medium text-[#64748B]">Total Soal Aktif</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {activePackage.totalQuestions}
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    Maks. {activePackage.skorMaksimalTotal} poin
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#64748B]">Durasi Ujian</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {activePackage.durasiMenit}
                    <span className="ml-1 font-sans text-xs font-medium text-[#475569]">mnt</span>
                  </div>
                  <div className="text-xs text-[#475569]">Auto-submit 00:00</div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#64748B]">Target Aman</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#102A54] tabular-nums">
                    {activePackage.targetAman}
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    PG Kumulatif {activePackage.passingGradeKumulatif}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#64748B]">Komposisi Aktif</div>
                  <div className="mt-1.5 space-y-0.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                    {SUBTEST_ORDER.map((sec) => (
                      <div key={sec} className="flex items-center justify-between max-w-[120px]">
                        <span className="text-[#475569]">{sec}</span>
                        <span>{activePackage.sections[sec].length} soal</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {!activePackage.isFullStandard && (
              <div className="mt-5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                <span className="font-semibold">Paket Batch / Parsial:</span> Paket ini memuat{' '}
                <span className="font-mono font-semibold">{activePackage.totalQuestions}</span> soal
                ({activePackage.availableSections.join(', ')}). Evaluasi hasil otomatis ditandai sebagai{' '}
                <span className="font-semibold">Mode Latihan Parsial</span>.
              </div>
            )}
          </div>

          {/* Right: Mode Selection & Quick-Start Controls */}
          <div className="flex flex-col justify-between rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">Pengaturan &amp; Mulai Simulasi</h2>
                <span className="font-mono text-xs text-[#475569] tabular-nums">
                  {activePackage.durasiMenit}:00
                </span>
              </div>

              {/* Mode Selector */}
              <div className="mt-4">
                <div className="mb-2 text-xs font-semibold text-[#334155]">
                  Pilih Perilaku Timer
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onChangeMode('strict')}
                    aria-pressed={selectedMode === 'strict'}
                    className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                      selectedMode === 'strict'
                        ? 'border-[#102A54] bg-[#EFF6FF] text-[#102A54]'
                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Mode Ujian Ketat</span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-[#475569]">
                      Tanpa tombol jeda. Menyerupai kondisi CAT BKN resmi.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeMode('practice')}
                    aria-pressed={selectedMode === 'practice'}
                    className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                      selectedMode === 'practice'
                        ? 'border-[#102A54] bg-[#EFF6FF] text-[#102A54]'
                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Mode Latihan</span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-[#475569]">
                      Tersedia tombol Jeda/Lanjutkan timer untuk belajar mandiri.
                    </p>
                  </button>
                </div>
              </div>

              {/* Quick Start Buttons — Prioritize TKP */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#334155]">Mulai Cepat Subtes</span>
                  {hasTkp && (
                    <span className="text-[11px] font-medium text-[#1D4ED8]">
                      Rekomendasi strategi: TKP dulu
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onStartExam(priorityStartSubtest)}
                  className="flex w-full items-center justify-between rounded-md bg-[#102A54] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E3A8A] transition-colors"
                >
                  <span>
                    Mulai Ujian dari {priorityStartSubtest} ({activePackage.sections[priorityStartSubtest].length} Soal)
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                {secondarySubtests.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {secondarySubtests.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onStartExam(sec)}
                        className="flex items-center justify-between rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#102A54] hover:bg-[#F8FAFC] transition-colors"
                      >
                        <span>
                          Mulai dari {sec} ({activePackage.sections[sec].length})
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-[#E2E8F0] pt-3.5 text-xs text-[#475569]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />
              <span>
                Pintasan keyboard aktif saat ujian: <span className="font-mono">A–E</span> jawab,{' '}
                <span className="font-mono">←/→</span> pindah, <span className="font-mono">R</span> ragu-ragu.
              </span>
            </div>
          </div>
        </section>

        {/* Official Passing Grade Table */}
        <section
          id="passing-grade"
          className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                Ketentuan Passing Grade &amp; Komposisi SKD 2026
              </h2>
              <p className="mt-0.5 text-sm text-[#475569]">
                Kelulusan Passing Grade bersifat konjungtif (wajib memenuhi ambang batas seluruh subtes).
              </p>
            </div>
            <div className="text-xs font-medium text-[#475569]">
              Acuan: {activePackage.acuanRegulasi}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-md border border-[#CBD5E1]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9] text-xs font-semibold text-[#334155]">
                  <th scope="col" className="px-4 py-3">Subtes</th>
                  <th scope="col" className="px-4 py-3">Soal Aktif</th>
                  <th scope="col" className="px-4 py-3">Skor Maks. Aktif</th>
                  <th scope="col" className="px-4 py-3">Passing Grade Resmi</th>
                  <th scope="col" className="px-4 py-3">Sistem Penilaian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {SUBTEST_ORDER.map((sec) => {
                  const meta = activePackage.subtestMeta[sec];
                  const isPresent = meta.jumlahSoalAktif > 0;
                  return (
                    <tr
                      key={sec}
                      className={isPresent ? 'bg-white' : 'bg-[#F8FAFC] text-[#94A3B8]'}
                    >
                      <td className="px-4 py-3">
                        <span className="font-bold text-[#0F172A]">{sec}</span>
                        <span className="ml-2 text-xs text-[#64748B]">{SUBTEST_LABELS[sec]}</span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {meta.jumlahSoalAktif}{' '}
                        <span className="text-xs text-[#64748B]">
                          / {meta.jumlahSoalStandar} standar
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">{meta.skorMaksimalAktif}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#102A54] tabular-nums">
                        ≥ {meta.passingGrade}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">{meta.sistemPenilaian}</td>
                    </tr>
                  );
                })}
                <tr className="border-t border-[#CBD5E1] bg-[#F8FAFC] font-semibold">
                  <td className="px-4 py-3 text-[#0F172A]">Total Kumulatif / Target Aman</td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {activePackage.totalQuestions} soal
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {activePackage.skorMaksimalTotal}
                  </td>
                  <td className="px-4 py-3 font-mono text-[#102A54] tabular-nums">
                    PG {activePackage.passingGradeKumulatif} · Target {activePackage.targetAman}
                  </td>
                  <td className="px-4 py-3 text-xs font-normal text-[#475569]">
                    Wajib lulus PG tiap subtes (TWK, TIU, dan TKP)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* JSON Source & Package Switcher */}
        <JsonPackagePanel
          packages={allPackages}
          savedCustomCount={savedCustomCount}
          activePackageId={activePackage.id}
          sessionProgressByPkg={sessionProgressByPkg}
          onSelectPackage={onSelectPackage}
          onImportPackage={onImportPackage}
          onPromoteTempPackage={onPromoteTempPackage}
          onDeletePackage={onDeletePackage}
        />

        {/* Dedicated JSON Format Guide & AI Conversion Prompt */}
        <JsonGuideSection />
      </main>
    </div>
  );
}
