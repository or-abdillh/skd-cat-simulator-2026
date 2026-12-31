/**
 * Strict AI conversion prompt and structural JSON schema template
 * derived directly from the official baseline attachment schema
 * (try_out_skd_01_2b0fc820.json).
 */

export const AI_CONVERSION_PROMPT_SNIPPET = `PERAN:
Anda adalah ekstraktor dokumen dan konverter JSON STRICT untuk aplikasi Simulator CAT BKN SKD CPNS 2026.

TUGAS:
Konversikan seluruh soal yang terdapat pada dokumen terlampir (.doc, .docx, .pdf, Google Doc, atau teks mentah) menjadi SATU objek JSON yang 100% valid dan mematuhi skema strict di bawah ini, tanpa memedulikan variasi format/tata letak dokumen sumber.

ATURAN WAJIB (STRICT):
1. FORMAT OUTPUT:
   - Keluarkan HANYA JSON mentah yang valid (UTF-8, tanda kutip ganda, tanpa komentar //, tanpa trailing comma, tanpa teks pengantar/penutup di luar blok JSON).
   - Escape seluruh baris baru di dalam string sebagai "\\n" dan tanda kutip ganda sebagai "\\"".
2. STRUKTUR AKAR (ROOT):
   - "title" (string wajib, tidak kosong): Judul paket try out dari dokumen.
   - "metadata" (objek wajib):
     * "acuan_regulasi": "Keputusan Menteri PANRB Nomor 674 Tahun 2026"
     * "total_soal": integer jumlah total soal yang berhasil diekstrak
     * "durasi_menit": 100 (atau sesuaikan jika dokumen menyebutkan durasi khusus)
     * "passing_grade": gunakan standar resmi TWK >= 65 (30 soal), TIU >= 80 (35 soal), TKP >= 166 (45 soal), total_kumulatif target_aman 425.
   - "sections" (objek wajib): HANYA boleh memuat kunci "TWK", "TIU", dan/atau "TKP".
     * Jika dokumen hanya berisi sebagian subtes (paket batch/parsial), sertakan HANYA subtes yang ada pada dokumen (atau array kosong [] untuk subtes yang tidak ada).
3. ATURAN PER SOAL:
   - "id": bilangan bulat positif UNIK di seluruh file (contoh: 1, 2, 3, ... tidak boleh duplikat).
   - "submateri": string topik tidak kosong (contoh: "Nasionalisme", "Verbal: Silogisme", "Pelayanan Publik"). Jika dokumen sumber tidak mencantumkan submateri, simpulkan nama submateri yang singkat dan relevan.
   - "question": teks pertanyaan lengkap.
     * Pertahankan baris baru menggunakan "\\n" dan daftar poin menggunakan "- ".
     * Untuk simbol matematika, gunakan Unicode (≥, ≤, ×, ÷, √, ²) atau notasi aman seperti sqrt(225) dan x^2. DILARANG memakai tag HTML mentah atau sintaks LaTeX ($$, \\frac).
   - "table" (OPSIONAL — sertakan HANYA jika soal pada dokumen memuat tabel data):
     * Format wajib: { "caption": "Judul tabel (opsional)", "headers": ["Kolom 1", "Kolom 2"], "rows": [["Baris 1 Kol 1", "Baris 1 Kol 2"]] }.
     * Hapus properti "table" jika soal tidak memiliki tabel.
   - "options": WAJIB memuat tepat 5 kunci "A", "B", "C", "D", "E" berupa string tidak kosong.
     * BERSIHKAN awalan huruf/tanda baca seperti "A. ", "a) ", atau "(A) " dari isi teks opsi.
   - ATURAN SKOR:
     * Untuk subtes "TWK" dan "TIU": WAJIB menyertakan "answer_key" (hanya "A"|"B"|"C"|"D"|"E") DAN "score_rule": { "correct": 5, "incorrect": 0 }.
     * Untuk subtes "TKP": WAJIB menyertakan "option_scores": { "A": angka, "B": angka, "C": angka, "D": angka, "E": angka } dengan bobot skala 1 sampai 5 (bilangan bulat >= 0). Jika dokumen sumber hanya mencantumkan 1 jawaban terbaik tanpa rincian bobot 1-5, berikan skor 5 untuk jawaban terbaik dan distribusi proporsional 4, 3, 2, 1 untuk opsi lainnya sesuai tingkat idealitas ASN.
   - "explanation": string pembahasan wajib tidak kosong. Jika dokumen tidak memuat pembahasan, tulis alasan ringkas 1-2 kalimat berdasarkan kunci/bobot soal.
4. INTEGRITAS EKSTRAKSI:
   - Jangan melompati soal, jangan meringkas teks soal secara berlebihan, dan jangan mengarang soal baru di luar isi dokumen sumber.

CONTOH SKEMA STRICT YANG HARUS DIIKUTI:
{
  "title": "Nama Paket Try Out SKD CPNS 2026",
  "metadata": {
    "acuan_regulasi": "Keputusan Menteri PANRB Nomor 674 Tahun 2026",
    "total_soal": 110,
    "durasi_menit": 100,
    "passing_grade": {
      "TWK": {
        "soal_min": 1,
        "soal_max": 30,
        "jumlah_soal": 30,
        "skor_maksimal": 150,
        "passing_grade": 65,
        "sistem_penilaian": "Benar +5, Salah/Kosong 0"
      },
      "TIU": {
        "soal_min": 31,
        "soal_max": 65,
        "jumlah_soal": 35,
        "skor_maksimal": 175,
        "passing_grade": 80,
        "sistem_penilaian": "Benar +5, Salah/Kosong 0"
      },
      "TKP": {
        "soal_min": 66,
        "soal_max": 110,
        "jumlah_soal": 45,
        "skor_maksimal": 225,
        "passing_grade": 166,
        "sistem_penilaian": "Skala 1-5, Kosong 0"
      },
      "total_kumulatif": {
        "skor_maksimal": 550,
        "passing_grade": 311,
        "target_aman": 425
      }
    }
  },
  "sections": {
    "TWK": [
      {
        "id": 1,
        "submateri": "<Nama Submateri TWK>",
        "question": "<Teks soal TWK>",
        "options": {
          "A": "<Isi opsi A tanpa awalan A.>",
          "B": "<Isi opsi B>",
          "C": "<Isi opsi C>",
          "D": "<Isi opsi D>",
          "E": "<Isi opsi E>"
        },
        "answer_key": "C",
        "score_rule": { "correct": 5, "incorrect": 0 },
        "explanation": "<Pembahasan soal TWK>"
      }
    ],
    "TIU": [
      {
        "id": 31,
        "submateri": "<Nama Submateri TIU>",
        "question": "<Teks soal TIU (gunakan \\n untuk baris baru, sqrt(...) atau x^2 untuk matematika)>",
        "table": {
          "caption": "<Opsional: judul tabel>",
          "headers": ["<Kolom 1>", "<Kolom 2>"],
          "rows": [
            ["<Sel 1A>", "<Sel 1B>"],
            ["<Sel 2A>", "<Sel 2B>"]
          ]
        },
        "options": {
          "A": "<Isi opsi A>",
          "B": "<Isi opsi B>",
          "C": "<Isi opsi C>",
          "D": "<Isi opsi D>",
          "E": "<Isi opsi E>"
        },
        "answer_key": "B",
        "score_rule": { "correct": 5, "incorrect": 0 },
        "explanation": "<Pembahasan soal TIU>"
      }
    ],
    "TKP": [
      {
        "id": 66,
        "submateri": "<Nama Submateri TKP>",
        "question": "<Teks soal TKP>",
        "options": {
          "A": "<Isi opsi A>",
          "B": "<Isi opsi B>",
          "C": "<Isi opsi C>",
          "D": "<Isi opsi D>",
          "E": "<Isi opsi E>"
        },
        "option_scores": { "A": 3, "B": 5, "C": 2, "D": 4, "E": 1 },
        "explanation": "<Pembahasan soal TKP>"
      }
    ]
  }
}

Sekarang ekstrak dokumen yang saya lampirkan menjadi JSON strict sesuai aturan di atas.`;

export const STRUCTURAL_JSON_TEMPLATE = JSON.stringify(
  {
    title: '<Judul Paket Try Out SKD CPNS 2026>',
    metadata: {
      acuan_regulasi: 'Keputusan Menteri PANRB Nomor 674 Tahun 2026',
      total_soal: 3,
      durasi_menit: 100,
      passing_grade: {
        TWK: {
          soal_min: 1,
          soal_max: 30,
          jumlah_soal: 30,
          skor_maksimal: 150,
          passing_grade: 65,
          sistem_penilaian: 'Benar +5, Salah/Kosong 0',
        },
        TIU: {
          soal_min: 31,
          soal_max: 65,
          jumlah_soal: 35,
          skor_maksimal: 175,
          passing_grade: 80,
          sistem_penilaian: 'Benar +5, Salah/Kosong 0',
        },
        TKP: {
          soal_min: 66,
          soal_max: 110,
          jumlah_soal: 45,
          skor_maksimal: 225,
          passing_grade: 166,
          sistem_penilaian: 'Skala 1-5, Kosong 0',
        },
        total_kumulatif: {
          skor_maksimal: 550,
          passing_grade: 311,
          target_aman: 425,
        },
      },
    },
    sections: {
      TWK: [
        {
          id: 1,
          submateri: '<Submateri TWK, misal: Nasionalisme>',
          question: '<Teks pertanyaan TWK>',
          options: {
            A: '<Teks pilihan A>',
            B: '<Teks pilihan B>',
            C: '<Teks pilihan C>',
            D: '<Teks pilihan D>',
            E: '<Teks pilihan E>',
          },
          answer_key: 'C',
          score_rule: { correct: 5, incorrect: 0 },
          explanation: '<Teks pembahasan TWK>',
        },
      ],
      TIU: [
        {
          id: 2,
          submateri: '<Submateri TIU, misal: Numerik: Perbandingan Kuantitatif>',
          question: '<Teks pertanyaan TIU (dukungan simbol √, ≥, ≤, x^2, sqrt(225))>',
          table: {
            caption: '<Opsional: Judul tabel data>',
            headers: ['<Header Kolom 1>', '<Header Kolom 2>'],
            rows: [
              ['<Baris 1 Kolom 1>', '<Baris 1 Kolom 2>'],
              ['<Baris 2 Kolom 1>', '<Baris 2 Kolom 2>'],
            ],
          },
          options: {
            A: '<Teks pilihan A>',
            B: '<Teks pilihan B>',
            C: '<Teks pilihan C>',
            D: '<Teks pilihan D>',
            E: '<Teks pilihan E>',
          },
          answer_key: 'B',
          score_rule: { correct: 5, incorrect: 0 },
          explanation: '<Teks pembahasan TIU>',
        },
      ],
      TKP: [
        {
          id: 3,
          submateri: '<Submateri TKP, misal: Pelayanan Publik>',
          question: '<Teks pertanyaan TKP>',
          options: {
            A: '<Teks pilihan A>',
            B: '<Teks pilihan B>',
            C: '<Teks pilihan C>',
            D: '<Teks pilihan D>',
            E: '<Teks pilihan E>',
          },
          option_scores: { A: 3, B: 5, C: 2, D: 4, E: 1 },
          explanation: '<Teks pembahasan TKP>',
        },
      ],
    },
  },
  null,
  2
);

export const SCHEMA_SPEC_ROWS = [
  {
    field: 'title',
    type: 'string (wajib)',
    rule: 'Judul paket soal yang tampil di Lobby, Header Ujian, dan Laporan Hasil.',
  },
  {
    field: 'metadata',
    type: 'object (opsional)',
    rule: 'Menentukan durasi_menit (default 100), acuan_regulasi, dan konfigurasi passing_grade / target_aman (default 425).',
  },
  {
    field: 'sections',
    type: 'object (wajib)',
    rule: 'Hanya menerima kunci "TWK", "TIU", dan/atau "TKP". Boleh parsial (misal hanya TKP saja) selama minimal ada 1 soal.',
  },
  {
    field: 'sections.<SUB>[].id',
    type: 'integer > 0 (wajib)',
    rule: 'Nomor soal unik di seluruh paket (tidak boleh duplikat antarsubtes).',
  },
  {
    field: 'sections.<SUB>[].submateri',
    type: 'string (wajib)',
    rule: 'Label topik soal (contoh: Nasionalisme, Verbal: Silogisme, Pelayanan Publik).',
  },
  {
    field: 'sections.<SUB>[].question',
    type: 'string (wajib)',
    rule: 'Teks soal. Mendukung baris baru (\\n), daftar poin (- ), simbol Unicode, serta notasi sqrt(...) dan x^2.',
  },
  {
    field: 'sections.<SUB>[].table',
    type: 'object / array 2D (opsional)',
    rule: 'Dirender sebagai tabel HTML rapi. Format: { caption?, headers?, rows: string[][] } atau array 2 dimensi.',
  },
  {
    field: 'sections.<SUB>[].options',
    type: 'object A–E (wajib)',
    rule: 'Wajib memuat tepat 5 kunci "A", "B", "C", "D", "E" dengan teks tidak kosong tanpa awalan huruf "A.".',
  },
  {
    field: 'answer_key & score_rule',
    type: 'wajib untuk TWK/TIU',
    rule: 'answer_key ("A"–"E") + score_rule ({ correct: 5, incorrect: 0 }). Bisa diganti option_scores bila berbobot khusus.',
  },
  {
    field: 'option_scores',
    type: 'wajib untuk TKP',
    rule: 'Objek bobot skor tiap opsi { A: 1..5, B: 1..5, C: 1..5, D: 1..5, E: 1..5 } (angka >= 0).',
  },
  {
    field: 'explanation',
    type: 'string (wajib)',
    rule: 'Pembahasan jawaban yang ditampilkan pada halaman Error Log & laporan ekspor teks.',
  },
];
