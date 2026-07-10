export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  getPlatform: () => Promise<NodeJS.Platform>;
  showSaveDialog: (options?: Partial<Electron.SaveDialogOptions>) => Promise<Electron.SaveDialogReturnValue>;
  showOpenDialog: (options?: Partial<Electron.OpenDialogOptions>) => Promise<Electron.OpenDialogReturnValue>;
  showMessageBox: (options: Partial<Electron.MessageBoxOptions>) => Promise<Electron.MessageBoxReturnValue>;
  showNotification: (opts: { title: string; body: string }) => Promise<void>;
  windowMinimize: () => Promise<void>;
  windowMaximize: () => Promise<void>;
  windowClose: () => Promise<void>;
  isWindowMaximized: () => Promise<boolean>;
  setBadgeCount: (count: number) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
  checkForUpdates: () => Promise<void>;
  getLogPath: () => Promise<string>;
  getAppPath: () => Promise<string>;
  onMenuAction: (cb: (action: string, ...args: unknown[]) => void) => () => void;
  onWindowStateChanged: (cb: (state: string) => void) => () => void;
  onUpdateAvailable: (cb: (info: { version: string; releaseNotes?: string }) => void) => () => void;
  onUpdateDownloadProgress: (cb: (percent: number) => void) => () => void;
  onUpdateDownloaded: (cb: (info: { version: string; releaseNotes?: string }) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export function isDesktop(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI;
}

export function getElectron(): ElectronAPI {
  if (!isDesktop()) {
    throw new Error('Not running in Electron');
  }
  return window.electronAPI!;
}
