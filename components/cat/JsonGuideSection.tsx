'use client';

import React, { useState } from 'react';
import { Check, Code2, Copy, Download, FileText, Sparkles } from 'lucide-react';
import {
  AI_CONVERSION_PROMPT_SNIPPET,
  SCHEMA_SPEC_ROWS,
  STRUCTURAL_JSON_TEMPLATE,
} from '@/lib/cat/promptTemplate';
import { MAX_SAVED_CUSTOM_PACKAGES } from '@/lib/cat/storage';
import { triggerTextDownload } from '@/lib/cat/scoring';

type GuideTab = 'prompt' | 'schema' | 'template';

export function JsonGuideSection() {
  const [activeTab, setActiveTab] = useState<GuideTab>('prompt');
  const [copiedKey, setCopiedKey] = useState<'prompt' | 'template' | null>(null);

  const handleCopy = async (text: string, key: 'prompt' | 'template') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2500);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2500);
    }
  };

  const handleDownloadJsonTemplate = () => {
    const blob = new Blob([STRUCTURAL_JSON_TEMPLATE], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template-skema-skd-2026.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="panduan-format-json"
      className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6"
    >
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Panduan Format JSON &amp; Prompt Konversi AI
          </h2>
          <p className="mt-0.5 text-sm text-[#475569]">
            Ubah dokumen soal <span className="font-mono text-xs">.doc</span>,{' '}
            <span className="font-mono text-xs">.docx</span>, PDF, atau Google Doc Anda menjadi berkas JSON yang lolos validasi strict sistem.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-1 self-start lg:self-auto"
          role="tablist"
          aria-label="Panduan format JSON"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'prompt'}
            onClick={() => setActiveTab('prompt')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'prompt'
                ? 'bg-[#102A54] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Prompt Agent AI
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'schema'}
            onClick={() => setActiveTab('schema')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'schema'
                ? 'bg-[#102A54] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Aturan Skema
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'template'}
            onClick={() => setActiveTab('template')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'template'
                ? 'bg-[#102A54] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Contoh Template JSON
          </button>
        </div>
      </div>

      {/* Tab 1: Ready-to-Use AI Conversion Prompt */}
      {activeTab === 'prompt' && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#334155]">
            <div>
              <div className="font-bold text-[#102A54]">01. Salin Prompt Strict</div>
              <p className="mt-1 leading-relaxed text-[#475569]">
                Gunakan tombol salin di bawah. Prompt sudah memuat aturan kunci, struktur TWK/TIU/TKP, tabel, dan simbol matematika.
              </p>
            </div>
            <div>
              <div className="font-bold text-[#102A54]">02. Lampirkan Dokumen ke Agent AI</div>
              <p className="mt-1 leading-relaxed text-[#475569]">
                Tempel prompt bersama file <span className="font-mono">.doc/.docx</span>, PDF, atau teks Google Doc di agent AI pilihan Anda.
              </p>
            </div>
            <div>
              <div className="font-bold text-[#102A54]">03. Unggah atau Tempel Hasilnya</div>
              <p className="mt-1 leading-relaxed text-[#475569]">
                Simpan output AI sebagai <span className="font-mono">.json</span> atau tempel langsung pada panel Sumber Paket Soal di atas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#334155]">
              Snipet Prompt Konversi Dokumen → JSON Strict (Kompatibel Penuh &amp; Parsial)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerTextDownload(
                    'prompt-konversi-cat-bkn-2026.txt',
                    AI_CONVERSION_PROMPT_SNIPPET
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#102A54] hover:text-[#102A54] transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Unduh .txt
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(AI_CONVERSION_PROMPT_SNIPPET, 'prompt')}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#102A54] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                {copiedKey === 'prompt' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Prompt Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Salin Prompt AI
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-md border border-[#CBD5E1] bg-[#0F172A]">
            <pre className="max-h-80 overflow-auto p-4 font-mono text-xs leading-relaxed text-[#E2E8F0] whitespace-pre-wrap">
              {AI_CONVERSION_PROMPT_SNIPPET}
            </pre>
          </div>
        </div>
      )}

      {/* Tab 2: Schema Validation Rules Table */}
      {activeTab === 'schema' && (
        <div className="mt-5 space-y-4">
          <div className="overflow-x-auto rounded-md border border-[#CBD5E1]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9] text-xs font-semibold text-[#334155]">
                  <th scope="col" className="px-4 py-2.5">Properti JSON</th>
                  <th scope="col" className="px-4 py-2.5">Tipe &amp; Status</th>
                  <th scope="col" className="px-4 py-2.5">Aturan Validasi Sistem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {SCHEMA_SPEC_ROWS.map((row) => (
                  <tr key={row.field} className="bg-white">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#102A54] whitespace-nowrap">
                      {row.field}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium text-[#334155] whitespace-nowrap">
                      {row.type}
                    </td>
                    <td className="px-4 py-2.5 text-xs leading-relaxed text-[#475569]">
                      {row.rule}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-[#475569]">
            <strong className="text-[#0F172A]">Catatan Penyimpanan Browser:</strong> Sistem menyediakan batas optimal hingga{' '}
            <span className="font-mono font-semibold text-[#0F172A]">
              {MAX_SAVED_CUSTOM_PACKAGES} paket kustom
            </span>{' '}
            di <span className="font-mono">localStorage</span> (di luar 1 paket bawaan) agar performa dan kuota memori browser tetap stabil saat berganti paket. Anda juga dapat memuat file JSON secara sementara tanpa menyimpannya ke browser.
          </p>
        </div>
      )}

      {/* Tab 3: Minimal Structural JSON Template */}
      {activeTab === 'template' && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#334155]">
              Kerangka Struktural JSON (Acuan Persis File Lampiran Try Out SKD 2026)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadJsonTemplate}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#102A54] hover:text-[#102A54] transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Unduh Template .json
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(STRUCTURAL_JSON_TEMPLATE, 'template')}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#102A54] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                {copiedKey === 'template' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Template Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Salin Template
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-md border border-[#CBD5E1] bg-[#0F172A]">
            <pre className="max-h-80 overflow-auto p-4 font-mono text-xs leading-relaxed text-[#E2E8F0]">
              {STRUCTURAL_JSON_TEMPLATE}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
