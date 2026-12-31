# Simulator CAT BKN SKD CPNS 2026

![Poster Open Source Simulator CAT BKN SKD CPNS 2026](./public/og-poster.jpg)

![Next.js](https://img.shields.io/badge/Next.js-15-0F172A?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-102A54?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-1D4ED8?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0284C7?style=flat-square&logo=tailwindcss)
![License](https://img.shields.io/badge/License-MIT-047857?style=flat-square)

Aplikasi web open-source simulator ujian **Computer Assisted Test (CAT) BKN** untuk **Seleksi Kompetensi Dasar (SKD) CPNS 2026** berbasis paket soal JSON dinamis. Dirancang dengan antarmuka datar (*flat*), kontras tinggi, responsif di desktop maupun perangkat seluler, dan bebas animasi berlebihan agar fokus pengerjaan ujian tetap terjaga.

> **Disclaimer:** Proyek ini adalah simulator latihan mandiri berbasis open-source yang mengacu pada ketentuan **Keputusan Menteri PANRB Nomor 674 Tahun 2026**, dan tidak berafiliasi secara resmi dengan Badan Kepegawaian Negara (BKN).

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Acuan Passing Grade SKD 2026](#acuan-passing-grade-skd-2026)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Memulai (Local Development)](#memulai-local-development)
- [Struktur Proyek](#struktur-proyek)
- [Format Paket Soal JSON & Konversi via Agent AI](#format-paket-soal-json--konversi-via-agent-ai)
- [Pintasan Keyboard Saat Ujian](#pintasan-keyboard-saat-ujian)
- [Kontribusi](#kontribusi)
- [Lisensi](#lisensi)

---

## Fitur Utama

### 1. Manajemen Paket Soal JSON Dinamis & Package Switcher
- **Tanpa Hardcode Soal:** Paket soal bawaan dimuat langsung dari berkas JSON statis (`/public/assets/aistudio/try_out_skd_01_2b0fc820.json`) sekaligus menjadi acuan validasi skema.
- **Unggah & Tempel Langsung:** Pengguna dapat mengunggah berkas `.json` (*drag & drop* atau pilih berkas) maupun menempel teks JSON secara langsung dengan validasi skema *strict* sebelum dimuat.
- **Penyimpanan Lokal Terkendali:** Mendukung penyimpanan hingga **5 paket kustom** di `localStorage` (di luar paket bawaan) untuk pergantian paket cepat, lengkap dengan indikator slot terpakai, opsi ganti otomatis paket terlama saat penuh, serta opsi **Muat Sementara** (hanya sesi aktif tanpa menghabiskan slot penyimpanan).
- **Dukungan Paket Utuh & Parsial (Batch):** Jumlah soal, komposisi subtes, skor maksimal, dan grid navigasi dihitung secara dinamis dari isi JSON aktif—mendukung latihan penuh 110 soal maupun paket parsial per subtes.
- **Panduan Format JSON & Prompt Agent AI:** Bagian khusus di Lobby berisi aturan validasi skema, contoh template `.json` siap unduh, dan **snipet prompt siap salin** untuk mengonversi dokumen `.doc`, `.docx`, PDF, atau Google Doc menjadi JSON *strict* melalui agent AI pilihan pengguna.

### 2. Lobby & Pengaturan Simulasi
- Ringkasan komposisi dinamis (`TWK`, `TIU`, `TKP`), durasi ujian, tabel Passing Grade resmi, dan **Target Aman (425)**.
- **Pilihan Mode Timer:**
  - **Mode Ujian Ketat:** Timer berjalan penuh tanpa tombol jeda, menyerupai kondisi CAT BKN resmi.
  - **Mode Latihan:** Menyediakan tombol Jeda/Lanjutkan dengan layar penutup soal agar evaluasi waktu tetap jujur.
- **Mulai Cepat Berbasis Strategi:** Memprioritaskan tombol mulai dari subtes **TKP** apabila tersedia di dalam paket, disertai opsi mulai dari subtes lain.
- **Lanjutkan Sesi Sebelumnya:** Progres jawaban, status ragu-ragu, nomor aktif, dan sisa waktu disimpan otomatis ke `localStorage` dengan kunci terpisah per paket.

### 3. Halaman Ujian CAT BKN
- **Header Sticky Ringkas:** Menampilkan judul paket, timer hitung mundur `MM:SS` (`tabular-nums`) yang berubah merah dengan penanda peringatan saat sisa `< 5 menit` dan otomatis menyelesaikan ujian (*auto-submit*) saat `00:00`, indikator terjawab, pengatur ukuran teks (`A-`, `A`, `A+`), serta tombol **Selesai Ujian** dengan modal konfirmasi jika masih ada soal kosong atau ragu-ragu.
- **Rendering Konten Aman:** Mendukung teks multi-baris, simbol matematika Unicode, notasi `sqrt(...)` dan pangkat `x^2` tanpa injeksi HTML mentah, serta render tabel HTML rapi jika soal memiliki properti `table`.
- **Navigasi Soal Lengkap:** Filter subtes dinamis dan grid nomor berkode warna ganda (*Aktif*, *Terjawab*, *Ragu-Ragu*, *Belum Dijawab*) yang adaptif sebagai sidebar desktop maupun *drawer* di perangkat seluler.

### 4. Skoring, Error Log & Ekspor Laporan
- Perhitungan skor langsung dari bobot JSON (`answer_key` + `score_rule` untuk TWK/TIU, serta `option_scores` skala 1–5 untuk TKP; bernilai `0` jika kosong).
- **Evaluasi Kelulusan Konjungtif:** Menilai kelulusan Passing Grade seluruh subtes secara bersamaan untuk paket utuh (110 soal), atau menandai otomatis sebagai **Mode Latihan Parsial** bila komposisi soal tidak lengkap.
- **Ringkasan Analitik:** Total skor, rincian per subtes, jarak poin ke **Target Aman 425**, jumlah kosong, dan total waktu pengerjaan.
- **Error Log Interaktif & Ekspor `.txt`:** Filter pembahasan (*Semua*, *Salah TWK/TIU*, *TKP < 5*, *Ragu-ragu*) lengkap dengan jawaban pengguna, kunci/rincian bobot opsi 1–5, pembahasan, dan tombol unduh laporan dalam format berkas teks `.txt`.

---

## Acuan Passing Grade SKD 2026

Berdasarkan **Keputusan Menteri PANRB Nomor 674 Tahun 2026**:

| Subtes | Jumlah Soal Standar | Skor Maksimal | Passing Grade | Sistem Penilaian |
| :--- | :---: | :---: | :---: | :--- |
| **TWK** (Tes Wawasan Kebangsaan) | 30 | 150 | **≥ 65** | Benar +5, Salah/Kosong 0 |
| **TIU** (Tes Intelegensia Umum) | 35 | 175 | **≥ 80** | Benar +5, Salah/Kosong 0 |
| **TKP** (Tes Karakteristik Pribadi) | 45 | 225 | **≥ 166** | Skala bobot 1–5, Kosong 0 |
| **Total Kumulatif** | **110** | **550** | **311** *(Konjungtif)* | **Target Aman: 425** · Durasi: **100 menit** |

---

## Teknologi yang Digunakan

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router) & [React 19](https://react.dev/)
- **Bahasa:** [TypeScript 5](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Ikon:** [Lucide React](https://lucide.dev/)
- **Tipografi:** `Plus Jakarta Sans` (antarmuka & teks soal) dan `IBM Plex Mono` (timer, skor, grid nomor `tabular-nums`)
- **Persistensi:** Client-side `localStorage` (tanpa ketergantungan database eksternal)

---

## Memulai (Local Development)

### Prasyarat
- **Node.js** versi `20.x` atau lebih baru
- **npm**, **pnpm**, atau **bun**

### Langkah Instalasi

1. **Clone repositori:**
   ```bash
   git clone https://github.com/<username>/<repo-name>.git
   cd <repo-name>
   ```

2. **Pasang dependensi:**
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser Anda.

### Perintah yang Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan aplikasi dalam mode pengembangan |
| `npm run build` | Membangun bundle produksi Next.js |
| `npm run start` | Menjalankan server produksi dari hasil build |
| `npm run lint` | Menjalankan pemeriksaan ESLint pada seluruh proyek |

---

## Struktur Proyek

```text
├── app/
│   ├── globals.css                 # Konfigurasi Tailwind v4 & aksesibilitas reduced-motion
│   ├── layout.tsx                  # Root layout, metadata, dan pemuatan font Google
│   └── page.tsx                    # Entry point halaman utama
├── components/
│   └── cat/
│       ├── CatSimulatorApp.tsx     # Orkestrator state, pemuat JSON bawaan, dan transisi view
│       ├── LobbyView.tsx           # Halaman Lobby, mode timer, Passing Grade, dan mulai cepat
│       ├── JsonPackagePanel.tsx    # Package Switcher, unggah/tempel JSON, dan kontrol slot lokal
│       ├── JsonGuideSection.tsx    # Panduan skema, template JSON, dan snipet prompt Agent AI
│       ├── ExamView.tsx            # Halaman ujian CAT, timer, pintasan keyboard, dan grid soal
│       ├── QuestionContent.tsx     # Formatter teks/Unicode/matematika aman & tabel HTML
│       └── ResultsView.tsx         # Halaman hasil skoring, Error Log, dan ekspor berkas .txt
├── lib/
│   └── cat/
│       ├── types.ts                # Definisi tipe TypeScript & konstanta standar SKD 2026
│       ├── validator.ts            # Validator skema JSON strict & normalisasi paket utuh/parsial
│       ├── storage.ts              # Manajemen localStorage (batas 5 paket kustom & sesi per paket)
│       ├── scoring.ts              # Mesin perhitungan nilai, filter Error Log, & generator .txt
│       └── promptTemplate.ts       # Snipet prompt konversi AI & kerangka template JSON
└── public/
    ├── og-poster.jpg                            # OpenGraph & Twitter social preview poster
    └── assets/aistudio/
        └── try_out_skd_01_2b0fc820.json         # Paket soal try out bawaan
```

---

## Format Paket Soal JSON & Konversi via Agent AI

Aplikasi memvalidasi setiap berkas JSON secara *strict* sebelum dimuat. Struktur dasar yang diterima adalah sebagai berikut:

```json
{
  "title": "Nama Paket Try Out SKD CPNS 2026",
  "metadata": {
    "acuan_regulasi": "Keputusan Menteri PANRB Nomor 674 Tahun 2026",
    "total_soal": 110,
    "durasi_menit": 100,
    "passing_grade": {
      "TWK": { "jumlah_soal": 30, "skor_maksimal": 150, "passing_grade": 65 },
      "TIU": { "jumlah_soal": 35, "skor_maksimal": 175, "passing_grade": 80 },
      "TKP": { "jumlah_soal": 45, "skor_maksimal": 225, "passing_grade": 166 },
      "total_kumulatif": { "skor_maksimal": 550, "passing_grade": 311, "target_aman": 425 }
    }
  },
  "sections": {
    "TWK": [
      {
        "id": 1,
        "submateri": "<Nama Submateri>",
        "question": "<Teks soal TWK>",
        "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
        "answer_key": "C",
        "score_rule": { "correct": 5, "incorrect": 0 },
        "explanation": "<Pembahasan>"
      }
    ],
    "TIU": [
      {
        "id": 31,
        "submateri": "<Nama Submateri>",
        "question": "<Teks soal TIU>",
        "table": {
          "caption": "<Opsional: Judul tabel>",
          "headers": ["Kolom 1", "Kolom 2"],
          "rows": [["Data 1", "Data 2"]]
        },
        "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
        "answer_key": "B",
        "score_rule": { "correct": 5, "incorrect": 0 },
        "explanation": "<Pembahasan>"
      }
    ],
    "TKP": [
      {
        "id": 66,
        "submateri": "<Nama Submateri>",
        "question": "<Teks soal TKP>",
        "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
        "option_scores": { "A": 3, "B": 5, "C": 2, "D": 4, "E": 1 },
        "explanation": "<Pembahasan>"
      }
    ]
  }
}
```

### Mengonversi Dokumen Soal (`.doc`, `.docx`, PDF, Google Doc)
Jika Anda memiliki bank soal dalam format dokumen teks, buka bagian **Panduan Format JSON & Prompt Konversi AI** langsung di halaman Lobby aplikasi untuk:
1. Menyalin **Prompt Agent AI** siap pakai yang memaksa output JSON 100% sesuai validator sistem.
2. Mengunduh **Template `.json`** sebagai referensi struktural.
3. Mengunggah atau menempel hasil ekstraksi JSON ke panel **Sumber Paket Soal (JSON)**.

---

## Pintasan Keyboard Saat Ujian

| Tombol | Aksi |
| :---: | :--- |
| `A` – `E` | Memilih opsi jawaban A, B, C, D, atau E |
| `←` | Pindah ke soal sebelumnya |
| `→` | Pindah ke soal berikutnya |
| `R` | Menandai / menghapus status **Ragu-Ragu** |
| `Enter` | Menjalankan **Simpan & Lanjutkan** |

---

## Kontribusi

Kontribusi sangat terbuka untuk meningkatkan kualitas simulasi, aksesibilitas, maupun dukungan format soal baru.

1. *Fork* repositori ini.
2. Buat *branch* fitur baru (`git checkout -b feat/nama-fitur`).
3. Pastikan kode lolos pemeriksaan lint dan build produksi:
   ```bash
   npm run lint
   npm run build
   ```
4. *Commit* perubahan Anda dengan pesan yang jelas (`git commit -m "feat: tambah fitur ..."`).
5. *Push* ke *branch* tersebut dan ajukan **Pull Request**.

---

## Lisensi

Proyek ini didistribusikan di bawah lisensi **MIT**. Anda bebas menggunakan, memodifikasi, dan mendistribusikan ulang proyek ini dengan tetap menyertakan pemberitahuan hak cipta dan lisensi asli.
