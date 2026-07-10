import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { PwaRegister } from '@/components/providers/PwaRegister';
import { ProactiveTokenRefresh } from '@/components/providers/ProactiveTokenRefresh';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClientProvider } from '@/components/providers/QueryClientProvider';
import { ToastStack } from '@/components/ui/ToastStack';
import { LastNoticeWatcher } from '@/components/ui/LastNoticeWatcher';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

export const metadata: Metadata = {
  title: 'RhinoKhata — Software Innovation Studio',
  description: 'RhinoKhata is a Kathmandu-based software engineering studio building modern digital products — creators of RhinoKhata and RhinoKhata.',
  keywords: ['software company Nepal', 'web development Kathmandu', 'RhinoKhata', 'RhinoKhata', 'RhinoKhata', 'IT company Nepal'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'RhinoKhata',
    statusBarStyle: 'black-translucent',
    startupImage: ['/icon-512.png'],
  },
  applicationName: 'RhinoKhata',
  formatDetection: {
    telephone: true,
    date: true,
    address: true,
    email: true,
    url: true,
  },
  icons: {
    icon: [
      { url: '/favicon.png', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-180.png', sizes: '180x180', type: 'image/png' },
      { url: '/icon-152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icon-144.png', sizes: '144x144', type: 'image/png' },
      { url: '/icon-120.png', sizes: '120x120', type: 'image/png' },
      { url: '/icon-76.png', sizes: '76x76', type: 'image/png' },
      { url: '/icon-60.png', sizes: '60x60', type: 'image/png' },
    ],
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={cn("font-sans", geist.variable)} suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-title" content="RhinoKhata" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-startup-image" href="/icon-512.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Fraunces:ital,wght@0,400;0,700;1,400;1,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <PwaRegister />
        <ProactiveTokenRefresh />
        <TooltipProvider>
          <ThemeProvider>
            <QueryClientProvider>{children}</QueryClientProvider>
          </ThemeProvider>
        </TooltipProvider>
        <ToastStack />
        <LastNoticeWatcher />
      </body>
    </html>
  );
}
