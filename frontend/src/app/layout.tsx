import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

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
  themeColor: '#1613ec',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="warta" className={jakarta.variable}>
      <body className="min-h-dvh font-sans text-base-content antialiased">{children}</body>
    </html>
  );
}
