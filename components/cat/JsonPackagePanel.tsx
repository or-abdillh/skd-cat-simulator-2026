'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ClipboardPaste,
  FileJson,
  HardDrive,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExamPackage } from '@/lib/cat/types';
import { MAX_SAVED_CUSTOM_PACKAGES } from '@/lib/cat/storage';

export interface ImportPackageOptions {
  saveToBrowser: boolean;
  replaceOldest: boolean;
}

export type ImportPackageResponse =
  | { ok: true; examPackage: ExamPackage; savedToBrowser: boolean }
  | { ok: false; limitReached?: boolean; errors: string[] };

interface JsonPackagePanelProps {
  packages: ExamPackage[];
  savedCustomCount: number;
  activePackageId: string;
  sessionProgressByPkg: Record<
    string,
    { status: 'in_progress' | 'completed'; answered: number; total: number } | undefined
  >;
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

export function JsonPackagePanel({
  packages,
  savedCustomCount,
  activePackageId,
  sessionProgressByPkg,
  onSelectPackage,
  onImportPackage,
  onPromoteTempPackage,
  onDeletePackage,
}: JsonPackagePanelProps) {
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [saveToBrowser, setSaveToBrowser] = useState<boolean>(true);
  const [replaceOldest, setReplaceOldest] = useState<boolean>(false);
  const [pasteText, setPasteText] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isStorageFull = savedCustomCount >= MAX_SAVED_CUSTOM_PACKAGES;

  const processJsonString = (rawText: string, sourceName?: string) => {
    setValidationErrors([]);
    setSuccessMessage(null);

    const trimmed = rawText.trim();
    if (!trimmed) {
      setValidationErrors([
        'Konten JSON masih kosong. Unggah file .json atau tempel teks JSON terlebih dahulu.',
      ]);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Sintaks JSON tidak valid.';
      setValidationErrors([`Gagal membaca sintaks JSON: ${detail}`]);
      return;
    }

    const result = onImportPackage(parsed, sourceName, {
      saveToBrowser,
      replaceOldest,
    });
    if (!result.ok) {
      setValidationErrors(result.errors);
      return;
    }

    setSuccessMessage(
      result.savedToBrowser
        ? `Paket "${result.examPackage.title}" (${result.examPackage.totalQuestions} soal) lolos validasi, disimpan ke browser, dan diaktifkan.`
        : `Paket "${result.examPackage.title}" (${result.examPackage.totalQuestions} soal) lolos validasi dan dimuat sementara untuk sesi ini.`
    );
    setPasteText('');
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setValidationErrors(['Format berkas harus berekstensi .json.']);
      setSuccessMessage(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      processJsonString(text, file.name);
    };
    reader.onerror = () => {
      setValidationErrors(['Gagal membaca berkas dari perangkat Anda. Silakan coba lagi.']);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const handlePromote = (pkgId: string) => {
    setValidationErrors([]);
    setSuccessMessage(null);
    const res = onPromoteTempPackage(pkgId, isStorageFull);
    if (!res.ok) {
      setValidationErrors(res.errors);
      return;
    }
    setSuccessMessage(
      `Paket "${res.examPackage.title}" berhasil disimpan permanen ke Package Switcher browser.`
    );
  };

  return (
    <section
      id="sumber-paket-json"
      className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Sumber Paket Soal (JSON)
          </h2>
          <p className="mt-0.5 text-sm text-[#475569]">
            Beralih antar paket tersimpan di browser, unggah file{' '}
            <span className="font-mono text-xs">.json</span> baru, atau tempel JSON secara langsung.
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] tabular-nums">
            <HardDrive className="h-3.5 w-3.5 text-[#102A54]" aria-hidden="true" />
            <span>
              Slot Browser: {savedCustomCount} / {MAX_SAVED_CUSTOM_PACKAGES} paket kustom
            </span>
          </div>
          <a
            href="#panduan-format-json"
            className="text-xs font-medium text-[#1D4ED8] underline underline-offset-2 hover:text-[#102A54]"
          >
            Butuh konversi dari DOCX / Google Doc? Lihat Prompt AI
          </a>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Package Switcher */}
        <div className="lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Daftar Paket Aktif (Package Switcher)
            </h3>
            <span className="text-xs text-[#64748B]">Auto-save sesi dipisah per paket</span>
          </div>

          <div className="divide-y divide-[#E2E8F0] rounded-md border border-[#CBD5E1]">
            {packages.map((pkg) => {
              const isActive = pkg.id === activePackageId;
              const progress = sessionProgressByPkg[pkg.id];
              const compParts = pkg.availableSections.map(
                (sec) => `${sec} ${pkg.sections[sec].length}`
              );

              return (
                <div
                  key={pkg.id}
                  className={`flex flex-col gap-3 p-3.5 transition-colors duration-100 sm:flex-row sm:items-center sm:justify-between ${
                    isActive ? 'bg-[#EFF6FF]' : 'bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPackage(pkg.id);
                      setConfirmDeleteId(null);
                    }}
                    className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isActive ? 'text-[#102A54]' : 'text-[#0F172A]'
                        }`}
                      >
                        {pkg.title}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569] tabular-nums">
                      <span>
                        {pkg.isDefault
                          ? 'Paket Bawaan'
                          : pkg.isTemporary
                            ? 'Sementara (Tidak disimpan)'
                            : pkg.sourceName || 'Tersimpan di Browser'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {pkg.totalQuestions} soal ({compParts.join(' / ')})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.isFullStandard ? 'Utuh' : 'Parsial'}</span>
                      {progress && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              progress.status === 'completed'
                                ? 'font-medium text-[#047857]'
                                : 'font-medium text-[#1D4ED8]'
                            }
                          >
                            {progress.status === 'completed'
                              ? 'Selesai (Hasil Tersimpan)'
                              : `Berlangsung (${progress.answered}/${progress.total})`}
                          </span>
                        </>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    {pkg.isTemporary && (
                      <button
                        type="button"
                        onClick={() => handlePromote(pkg.id)}
                        title={
                          isStorageFull
                            ? 'Simpan ke browser (menggantikan paket kustom terlama)'
                            : 'Simpan permanen ke Package Switcher browser'
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#102A54] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102A54] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Simpan
                      </button>
                    )}

                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A54] whitespace-nowrap">
                        <CheckCircle2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                        Aktif
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectPackage(pkg.id)}
                        className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#102A54] hover:text-[#102A54] transition-colors whitespace-nowrap"
                      >
                        Pilih Paket
                      </button>
                    )}

                    {!pkg.isDefault && (
                      <>
                        {confirmDeleteId === pkg.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeletePackage(pkg.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-[#B91C1C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] whitespace-nowrap"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] whitespace-nowrap"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(pkg.id)}
                            aria-label={`Hapus paket ${pkg.title}`}
                            title={
                              pkg.isTemporary ? 'Tutup paket sementara' : 'Hapus paket tersimpan'
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Upload / Paste JSON + Storage Option */}
        <div className="lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">Tambah / Ganti Paket JSON</h3>
            <div className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setInputMode('upload');
                  setValidationErrors([]);
                }}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  inputMode === 'upload'
                    ? 'bg-[#102A54] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Unggah .json
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('paste');
                  setValidationErrors([]);
                }}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  inputMode === 'paste'
                    ? 'bg-[#102A54] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                Tempel JSON
              </button>
            </div>
          </div>

          {/* Client Storage Option Controls */}
          <div className="mb-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={saveToBrowser}
                  onChange={(e) => {
                    setSaveToBrowser(e.target.checked);
                    setValidationErrors([]);
                  }}
                  className="h-4 w-4 rounded border-[#94A3B8] accent-[#102A54]"
                />
                <span>
                  Simpan ke penyimpanan browser (maks. {MAX_SAVED_CUSTOM_PACKAGES} paket)
                </span>
              </label>
              <span className="font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                {saveToBrowser
                  ? `Terpakai ${savedCustomCount}/${MAX_SAVED_CUSTOM_PACKAGES}`
                  : 'Mode sementara'}
              </span>
            </div>

            {saveToBrowser && isStorageFull && (
              <div className="mt-2.5 flex flex-col gap-1.5 border-t border-[#E2E8F0] pt-2 text-xs text-[#92400E]">
                <p>
                  Slot penyimpanan penuh ({MAX_SAVED_CUSTOM_PACKAGES}/{MAX_SAVED_CUSTOM_PACKAGES}).
                  Hapus paket lama di daftar sebelah kiri, matikan centang simpan untuk muat sementara, atau aktifkan opsi ganti otomatis:
                </p>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#92400E]">
                  <input
                    type="checkbox"
                    checked={replaceOldest}
                    onChange={(e) => setReplaceOldest(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#D97706] accent-[#B45309]"
                  />
                  <span>Gantikan paket kustom terlama secara otomatis saat memuat file baru</span>
                </label>
              </div>
            )}

            {!saveToBrowser && (
              <p className="mt-1.5 text-[11.5px] text-[#475569]">
                File JSON hanya aktif selama halaman ini terbuka (tidak tersimpan di{' '}
                <span className="font-mono">localStorage</span>). Anda tetap bisa menyimpannya nanti dari daftar paket.
              </p>
            )}
          </div>

          {inputMode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-md border border-dashed px-5 py-7 text-center transition-colors ${
                isDragging
                  ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                  : 'border-[#94A3B8] bg-[#F8FAFC] hover:border-[#102A54]'
              }`}
            >
              <FileJson className="h-8 w-8 text-[#102A54]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#0F172A]">
                Pilih atau seret berkas paket soal (.json) ke sini
              </p>
              <p className="mt-1 max-w-md text-xs text-[#475569]">
                Mendukung paket utuh (110 soal) maupun batch parsial serta properti tabel opsional pada soal.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  handleFileSelected(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Pilih Berkas JSON
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={7}
                spellCheck={false}
                placeholder='Tempel JSON hasil ekstraksi AI atau file paket soal sesuai skema strict di sini...'
                className="w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#64748B]">
                  Skema divalidasi strict sebelum dimuat ke simulator.
                </span>
                <button
                  type="button"
                  onClick={() => processJsonString(pasteText, 'JSON Tempel')}
                  className="inline-flex items-center gap-2 rounded-md bg-[#102A54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
                >
                  {saveToBrowser ? 'Validasi & Simpan Paket' : 'Validasi & Muat Sementara'}
                </button>
              </div>
            </div>
          )}

          {/* Validation Feedback */}
          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="mt-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
            >
              <div className="flex items-center gap-2 font-semibold text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Validasi / Penyimpanan Gagal ({validationErrors.length} temuan)</span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {validationErrors.slice(0, 8).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
                {validationErrors.length > 8 && (
                  <li className="font-medium">
                    ...dan {validationErrors.length - 8} kesalahan lainnya.
                  </li>
                )}
              </ul>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-3 flex items-start gap-2 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-xs font-medium text-[#065F46]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
