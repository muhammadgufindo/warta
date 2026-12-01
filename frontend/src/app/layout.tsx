import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });
const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });

const siteUrl = process.env.APP_URL ?? 'http://localhost:8080';
const description = 'Warta adalah ruang tulis bersama: tulis, bagikan, dan kelola post Anda dengan aman, lengkap dengan gambar yang otomatis dikompres.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Warta', template: '%s · Warta' },
  description,
  applicationName: 'Warta',
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
  openGraph: { type: 'website', siteName: 'Warta', locale: 'id_ID', title: 'Warta', description },
  twitter: { card: 'summary_large_image', title: 'Warta', description },
};

export const viewport: Viewport = {
  themeColor: '#0b5563',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="warta" className={`${geist.variable} ${geistMono.variable} ${instrument.variable}`}>
      <body className="min-h-dvh font-sans text-base-content antialiased">{children}</body>
    </html>
  );
}
