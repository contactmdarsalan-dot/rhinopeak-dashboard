import { NextRequest, NextResponse } from 'next/server';
import { readFileSync, existsSync } from 'fs';
import path from 'path';

const INSTALLER_DIR = path.join(process.cwd(), 'dist-electron');

const PLATFORM_FILES: Record<string, string> = {
  win32: 'RhinoKhata Setup.exe',
  win64: 'RhinoKhata Setup.exe',
  darwin: 'RhinoKhata.dmg',
  linux: 'RhinoKhata.AppImage',
};

const PLATFORM_ALT_FILES: Record<string, string[]> = {
  win32: ['RhinoKhata Setup.exe', 'RhinoKhata Setup.msi', 'latest.yml'],
  darwin: ['RhinoKhata.dmg', 'RhinoKhata.zip', 'latest-mac.yml'],
  linux: ['RhinoKhata.AppImage', 'RhinoKhata.deb', 'latest-linux.yml'],
};

export async function GET(request: NextRequest) {
  const platform = request.nextUrl.searchParams.get('platform') || '';
  const ua = request.headers.get('user-agent') || '';

  let detected: string;
  if (platform) {
    detected = platform;
  } else if (ua.includes('Windows') || ua.includes('Win64')) {
    detected = 'win64';
  } else if (ua.includes('Mac OS') || ua.includes('Darwin')) {
    detected = 'darwin';
  } else if (ua.includes('Linux')) {
    detected = 'linux';
  } else {
    detected = 'win64';
  }

  const files = PLATFORM_ALT_FILES[detected] || [PLATFORM_FILES[detected] || 'RhinoKhata Setup.exe'];

  for (const file of files) {
    const filePath = path.join(INSTALLER_DIR, file);
    if (existsSync(filePath)) {
      const buffer = readFileSync(filePath);
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${file}"`,
          'Content-Length': String(buffer.length),
        },
      });
    }
  }

  const githubUrl = 'https://github.com/anomalyco/RhinoKhata-Dashboard/releases/latest';
  return NextResponse.redirect(githubUrl, 302);
}
