'use client';

import { useRef, useState, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';

type Platform = 'win' | 'mac' | 'linux';

function detectPlatform(): Platform {
  if (typeof window === 'undefined') return 'win';
  const ua = navigator.userAgent;
  if (ua.includes('Windows') || ua.includes('Win64')) return 'win';
  if (ua.includes('Mac OS') || ua.includes('Darwin')) return 'mac';
  return 'linux';
}

const PLATFORM_LABELS: Record<Platform, string> = {
  win: 'Download for Windows',
  mac: 'Download for macOS',
  linux: 'Download for Linux',
};

const PLATFORM_PARAMS: Record<string, string> = {
  win: 'win64',
  mac: 'darwin',
  linux: 'linux',
};

function DownloadCard({
  title,
  description,
  icon,
  buttonLabel,
  onDownload,
  downloading,
  primary,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  buttonLabel: string;
  onDownload: () => void;
  downloading: boolean;
  primary?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-8 sm:p-10 transition-all duration-300 ${
        primary
          ? 'border-brand-green-200 bg-brand-green-50/60 shadow-lg shadow-brand-green-900/5'
          : 'border-gray-200 bg-white shadow-sm'
      }`}
    >
      <div className="flex flex-col items-center text-center gap-6">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
          primary ? 'bg-brand-green-500 text-white' : 'bg-gray-100 text-gray-600'
        }`}>
          {icon}
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-500 text-sm leading-relaxed max-w-xs">{description}</p>
        </div>
        <button
          type="button"
          onClick={onDownload}
          disabled={downloading}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
            primary
              ? 'bg-brand-green-500 text-white hover:bg-brand-green-600 hover:shadow-lg hover:shadow-brand-green-500/25 disabled:opacity-60'
              : 'bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-60'
          }`}
        >
          {downloading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Downloading...
            </>
          ) : (
            <>
              {buttonLabel}
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function DownloadAppsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const [desktopDL, setDesktopDL] = useState(false);
  const [mobileDL, setMobileDL] = useState(false);

  const isElectron = typeof window !== 'undefined' && !!window.electronAPI;

  const handleDesktopDownload = useCallback(async () => {
    setDesktopDL(true);
    try {
      const platform = detectPlatform();
      const isWindows = platform === 'win';

      if (isElectron && window.electronAPI) {
        const ext = isWindows ? '.exe' : platform === 'mac' ? '.dmg' : '.AppImage';
        const result = await window.electronAPI.showSaveDialog({
          defaultPath: `RhinoKhata-Setup${ext}`,
          filters: [{ name: 'Installer', extensions: [isWindows ? 'exe' : platform === 'mac' ? 'dmg' : 'AppImage'] }],
        });
        if (!result.canceled && result.filePath) {
          const resp = await fetch(`/api/download/desktop?platform=${PLATFORM_PARAMS[platform]}`);
          if (resp.ok && resp.redirected) {
            window.open(resp.url, '_blank');
          } else if (resp.ok) {
            const blob = await resp.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = result.filePath!.split(/[/\\]/).pop()!;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }
        }
      } else {
        const downloadUrl = `/api/download/desktop?platform=${PLATFORM_PARAMS[platform]}`;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `RhinoKhata-Setup${isWindows ? '.exe' : platform === 'mac' ? '.dmg' : '.AppImage'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch {
      window.open('https://github.com/anomalyco/RhinoKhata-Dashboard/releases/latest', '_blank');
    } finally {
      setDesktopDL(false);
    }
  }, [isElectron]);

  const handleMobileDownload = useCallback(async () => {
    setMobileDL(true);
    try {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      window.open(
        isIOS
          ? 'https://apps.apple.com/app/rhinokhata/id000000000'
          : 'https://play.google.com/store/apps/details?id=com.rhinokhata.mobile',
        '_blank'
      );
    } finally {
      setMobileDL(false);
    }
  }, []);

  const platform = typeof window !== 'undefined' ? detectPlatform() : 'win';

  return (
    <section id="download" className="w-full py-24 sm:py-32 bg-gradient-to-b from-white to-brand-green-50/20">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center mb-16"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-100/60 border border-brand-green-200/60 px-3.5 py-1.5 text-xs font-semibold text-brand-green-900 mb-4">
            <span className="h-2 w-2 rounded-full bg-brand-orange-500" />
            Get RhinoKhata
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight mb-4">
            Available on every platform
          </h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">
            Use RhinoKhata on your desktop, phone, or tablet — all your data stays in sync across devices.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -30 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
          >
            <DownloadCard
              primary
              title="Desktop App"
              description="Windows, macOS, and Linux. Install locally for faster performance, offline access, and native features."
              icon={
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
                </svg>
              }
              buttonLabel={PLATFORM_LABELS[platform]}
              onDownload={handleDesktopDownload}
              downloading={desktopDL}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
            transition={{ duration: 0.5, delay: 0.35, ease: 'easeOut' }}
          >
            <DownloadCard
              title="Mobile App"
              description="Available on iOS and Android. Manage your business on the go with real-time updates and mobile payments."
              icon={
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
                </svg>
              }
              buttonLabel="Get the Mobile App"
              onDownload={handleMobileDownload}
              downloading={mobileDL}
            />
          </motion.div>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-center text-gray-400 text-sm mt-10"
        >
          The desktop app auto-updates. Mobile apps available on Google Play and the App Store.
        </motion.p>
      </div>
    </section>
  );
}
