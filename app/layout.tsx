import type { Metadata } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Simulator CAT BKN SKD CPNS 2026',
  description:
    'Aplikasi web simulator ujian CAT BKN SKD CPNS 2026 (TWK, TIU, TKP) berbasis paket soal JSON dinamis sesuai KepmenPANRB 674/2026 dengan auto-save localStorage dan Error Log pembahasan.',
  openGraph: {
    title: 'Simulator CAT BKN SKD CPNS 2026',
    description:
      'Simulasi ujian CAT BKN SKD CPNS 2026 lengkap dengan manajemen paket soal JSON, timer 100 menit, evaluasi Passing Grade KepmenPANRB 674/2026, dan Error Log.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Simulator CAT BKN SKD CPNS 2026',
    description:
      'Simulasi ujian CAT BKN SKD CPNS 2026 lengkap dengan manajemen paket soal JSON, timer 100 menit, evaluasi Passing Grade KepmenPANRB 674/2026, dan Error Log.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#102A54]"
      >
        {children}
      </body>
    </html>
  );
}
