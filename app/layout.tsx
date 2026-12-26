import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '5 Minute Focus',
  description: 'Pick one. Tap start. Just five minutes.',
  icons: {
    icon: { url: '/brand/favicon.png?v=2', type: 'image/png', sizes: '64x64' },
    shortcut: '/favicon.ico?v=2',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f4f6fb',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
