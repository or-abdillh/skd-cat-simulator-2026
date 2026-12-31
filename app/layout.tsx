import type { Metadata, Viewport } from 'next';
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

const APP_BASE_URL = (() => {
  const raw = process.env.APP_URL?.trim();
  if (raw && (raw.startsWith('http://') || raw.startsWith('https://'))) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
})();

const SITE_NAME = 'Simulator CAT BKN SKD CPNS 2026';
const PAGE_TITLE = 'Simulator CAT BKN SKD CPNS 2026 – Open Source Try Out JSON';
const PAGE_DESCRIPTION =
  'Simulasi ujian CAT BKN SKD CPNS 2026 open-source berbasis JSON dinamis (TWK, TIU, TKP), timer 100 menit, Passing Grade KepmenPANRB 674/2026 & Error Log.';
const OG_IMAGE_PATH = '/og-poster.jpg';
const OG_IMAGE_ALT =
  'Poster Open Source Simulator CAT BKN SKD CPNS 2026 – TWK, TIU, TKP dengan mesin paket soal JSON dinamis dan timer 100:00';

export const viewport: Viewport = {
  themeColor: '#102A54',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_BASE_URL),
  title: {
    default: PAGE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: PAGE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: 'Education',
  classification: 'Open Source Educational Exam Simulator',
  keywords: [
    'CAT BKN',
    'SKD CPNS 2026',
    'Simulator CAT CPNS',
    'Try Out CPNS 2026',
    'TWK TIU TKP',
    'KepmenPANRB 674 2026',
    'Passing Grade CPNS 2026',
    'Open Source CAT Simulator',
    'Try Out JSON',
  ],
  authors: [{ name: 'Simulator CAT BKN SKD 2026 Open Source Project' }],
  creator: 'Simulator CAT BKN SKD 2026 Open Source Project',
  publisher: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: '/',
    siteName: SITE_NAME,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_PATH,
        secureUrl: `${APP_BASE_URL}${OG_IMAGE_PATH}`,
        width: 1376,
        height: 768,
        alt: OG_IMAGE_ALT,
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1376,
        height: 768,
        alt: OG_IMAGE_ALT,
      },
    ],
  },
  other: {
    'og:image:width': '1376',
    'og:image:height': '768',
  },
};

const jsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  alternateName: 'CAT BKN SKD 2026 Open Source',
  url: APP_BASE_URL,
  image: `${APP_BASE_URL}${OG_IMAGE_PATH}`,
  description: PAGE_DESCRIPTION,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'All',
  browserRequirements: 'Requires JavaScript and localStorage',
  inLanguage: 'id-ID',
  isAccessibleForFree: true,
  license: 'https://opensource.org/licenses/MIT',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'IDR',
  },
  featureList: [
    'Pemuatan paket soal JSON dinamis utuh (110 soal) dan parsial',
    'Package Switcher hingga 5 paket kustom di localStorage dan mode sementara',
    'Panduan skema JSON strict dan prompt konversi dokumen untuk Agent AI',
    'Timer 100 menit dengan Mode Ujian Ketat dan Mode Latihan',
    'Evaluasi Passing Grade konjungtif KepmenPANRB 674/2026 dan jarak ke Target Aman 425',
    'Error Log interaktif dan ekspor laporan pembahasan (.txt)',
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#102A54]"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
        {children}
      </body>
    </html>
  );
}
