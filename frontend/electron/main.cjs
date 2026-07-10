const {
  app, BrowserWindow, ipcMain, Tray, Menu, Notification,
  globalShortcut, dialog, shell, nativeImage
} = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

const isProd = app.isPackaged;
const isDev = !isProd;

let mainWindow = null;
let tray = null;
let serverProcess = null;
let trayIconBase64 = null;

const NEXTJS_DEV_PORT = 3000;
const NEXTJS_PROD_PORT = 3456;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

log.transports.file.level = 'info';
log.transports.console.level = isDev ? 'debug' : 'warn';

autoUpdater.logger = log;
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    show: false,
    title: 'RhinoKhata',
    icon: path.join(__dirname, 'icons', 'icon.png'),
    backgroundColor: '#0f1117',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: true,
    },
  });

  const menu = Menu.buildFromTemplate(createMenuTemplate());
  Menu.setApplicationMenu(menu);

  if (isDev) {
    mainWindow.loadURL(`http://localhost:${NEXTJS_DEV_PORT}`);
    mainWindow.webContents.openDevTools({ mode: 'bottom' });
  } else {
    startNextjsServer().then((port) => {
      mainWindow.loadURL(`http://localhost:${port}`);
    }).catch((err) => {
      log.error('Failed to start server:', err);
      mainWindow.loadFile(path.join(__dirname, '..', 'public', 'offline.html'));
    });
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isProd) {
      setTimeout(() => checkForUpdates(), 3000);
    }
  });

  mainWindow.on('close', (e) => {
    if (tray && !app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-state-changed', 'maximized');
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-state-changed', 'restored');
  });

  setupIpcHandlers();
}

function createMenuTemplate() {
  return [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Sale',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow?.webContents.send('menu-action', 'new-sale'),
        },
        {
          label: 'New Purchase',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => mainWindow?.webContents.send('menu-action', 'new-purchase'),
        },
        { type: 'separator' },
        {
          label: 'Export as CSV',
          accelerator: 'CmdOrCtrl+E',
          click: () => mainWindow?.webContents.send('menu-action', 'export-csv'),
        },
        { type: 'separator' },
        {
          label: 'Print',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow?.webContents.print(),
        },
        { type: 'separator' },
        isProd ? { role: 'quit' } : { role: 'close' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Navigate',
      submenu: [
        {
          label: 'Dashboard',
          accelerator: 'CmdOrCtrl+1',
          click: () => mainWindow?.webContents.send('menu-action', 'navigate', '/dashboard'),
        },
        {
          label: 'Sales',
          accelerator: 'CmdOrCtrl+2',
          click: () => mainWindow?.webContents.send('menu-action', 'navigate', '/sales'),
        },
        {
          label: 'Inventory',
          accelerator: 'CmdOrCtrl+3',
          click: () => mainWindow?.webContents.send('menu-action', 'navigate', '/inventory'),
        },
        {
          label: 'Accounting',
          accelerator: 'CmdOrCtrl+4',
          click: () => mainWindow?.webContents.send('menu-action', 'navigate', '/accounting'),
        },
        {
          label: 'Analytics',
          accelerator: 'CmdOrCtrl+5',
          click: () => mainWindow?.webContents.send('menu-action', 'navigate', '/analytics'),
        },
        { type: 'separator' },
        {
          label: 'Command Palette',
          accelerator: 'CmdOrCtrl+K',
          click: () => mainWindow?.webContents.send('menu-action', 'command-palette'),
        },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About RhinoKhata',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
      title: 'About RhinoKhata',
      message: `RhinoKhata v${app.getVersion()}`,
      detail: 'Business management platform for small and medium enterprises.\nBuilt with Next.js + Electron.',
            });
          },
        },
        { type: 'separator' },
        {
          label: 'Check for Updates',
          click: () => checkForUpdates(true),
        },
        { type: 'separator' },
        {
          label: 'Developer Tools',
          accelerator: 'F12',
          click: () => mainWindow?.webContents.toggleDevTools(),
        },
      ],
    },
  ];
}

function createTray() {
  const trayIconPath = path.join(__dirname, 'icons', 'tray.png');
  let trayIcon;

  try {
    trayIcon = nativeImage.createFromPath(trayIconPath);
    if (process.platform === 'win32') {
      trayIcon = trayIcon.resize({ width: 16, height: 16 });
    }
  } catch {
    trayIcon = nativeImage.createEmpty();
  }

  trayIconBase64 = trayIcon.toDataURL();
  tray = new Tray(trayIcon);
  tray.setToolTip('RhinoKhata');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Dashboard',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: 'Quick Sale',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.webContents.send('menu-action', 'new-sale');
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function startNextjsServer() {
  return new Promise((resolve, reject) => {
    const standaloneDir = path.join(
      __dirname, '..', '.next-build', 'standalone'
    );

    const env = {
      ...process.env,
      PORT: String(NEXTJS_PROD_PORT),
      NODE_ENV: 'production',
      HOSTNAME: '127.0.0.1',
    };

    serverProcess = spawn('node', ['server.js'], {
      cwd: standaloneDir,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const timeout = setTimeout(() => {
      log.warn('Server start timeout, proceeding anyway');
      resolve(NEXTJS_PROD_PORT);
    }, 30000);

    serverProcess.stdout.on('data', (data) => {
      const msg = data.toString();
      log.info(`[next] ${msg.trim()}`);
      if (msg.includes('http://localhost') || msg.includes('Listening on')) {
        clearTimeout(timeout);
        resolve(NEXTJS_PROD_PORT);
      }
    });

    serverProcess.stderr.on('data', (data) => {
      log.error(`[next] ${data.toString().trim()}`);
    });

    serverProcess.on('error', (err) => {
      clearTimeout(timeout);
      log.error('Failed to start Next.js server:', err);
      reject(err);
    });

    serverProcess.on('exit', (code) => {
      log.info(`Next.js server exited with code ${code}`);
    });
  });
}

function setupIpcHandlers() {
  ipcMain.handle('get-app-version', () => app.getVersion());

  ipcMain.handle('get-platform', () => process.platform);

  ipcMain.handle('show-save-dialog', async (_, options) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [
        { name: 'CSV', extensions: ['csv'] },
        { name: 'PDF', extensions: ['pdf'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      ...options,
    });
    return result;
  });

  ipcMain.handle('show-open-dialog', async (_, options) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      ...options,
    });
    return result;
  });

  ipcMain.handle('show-message-box', async (_, options) => {
    return dialog.showMessageBox(mainWindow, options);
  });

  ipcMain.handle('show-notification', (_, { title, body }) => {
    if (Notification.isSupported()) {
      const notif = new Notification({ title, body, silent: false });
      notif.on('click', () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      });
      notif.show();
    }
  });

  ipcMain.handle('window-minimize', () => mainWindow?.minimize());

  ipcMain.handle('window-maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.handle('window-close', () => mainWindow?.close());

  ipcMain.handle('is-window-maximized', () => mainWindow?.isMaximized() ?? false);

  ipcMain.handle('set-badge-count', (_, count) => {
    if (process.platform === 'darwin') {
      app.dock.setBadge(count > 0 ? String(count) : '');
    }
    if (tray) {
      const label = count > 0
        ? `RhinoKhata (${count})`
        : 'RhinoKhata';
      tray.setToolTip(label);
    }
  });

  ipcMain.handle('open-external', (_, url) => shell.openExternal(url));

  ipcMain.handle('check-for-updates', () => checkForUpdates(true));

  ipcMain.handle('get-log-path', () => app.getPath('logs'));

  ipcMain.handle('get-app-path', () => app.getAppPath());
}

function setupGlobalShortcuts() {
  const shortcuts = [
    { key: 'CmdOrCtrl+K', action: () => mainWindow?.webContents.send('menu-action', 'command-palette') },
    { key: 'CmdOrCtrl+N', action: () => mainWindow?.webContents.send('menu-action', 'new-sale') },
    { key: 'CmdOrCtrl+Shift+N', action: () => mainWindow?.webContents.send('menu-action', 'new-purchase') },
    { key: 'CmdOrCtrl+E', action: () => mainWindow?.webContents.send('menu-action', 'export-csv') },
    { key: 'CmdOrCtrl+1', action: () => mainWindow?.webContents.send('menu-action', 'navigate', '/dashboard') },
    { key: 'CmdOrCtrl+2', action: () => mainWindow?.webContents.send('menu-action', 'navigate', '/sales') },
    { key: 'CmdOrCtrl+3', action: () => mainWindow?.webContents.send('menu-action', 'navigate', '/inventory') },
    { key: 'CmdOrCtrl+4', action: () => mainWindow?.webContents.send('menu-action', 'navigate', '/accounting') },
  ];

  shortcuts.forEach(({ key, action }) => {
    const ret = globalShortcut.register(key, action);
    if (!ret) log.warn(`Failed to register shortcut: ${key}`);
  });
}

async function checkForUpdates(manual = false) {
  try {
    const result = await autoUpdater.checkForUpdates();
    if (result && result.updateInfo) {
      mainWindow?.webContents.send('update-available', {
        version: result.updateInfo.version,
        releaseNotes: result.updateInfo.releaseNotes,
      });
    }
  } catch (err) {
    log.warn('Update check failed:', err.message);
    if (manual) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'No Updates',
        message: `You're running the latest version (${app.getVersion()}).`,
      });
    }
  }
}

autoUpdater.on('download-progress', (progress) => {
  mainWindow?.webContents.send('update-download-progress', progress.percent);
});

autoUpdater.on('update-downloaded', (info) => {
  mainWindow?.webContents.send('update-downloaded', {
    version: info.version,
    releaseNotes: info.releaseNotes,
  });
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'Update Ready',
    message: `Version ${info.version} downloaded.`,
    detail: 'Install now or on quit.',
    buttons: ['Install Now', 'Later'],
    defaultId: 0,
  }).then(({ response }) => {
    if (response === 0) {
      app.isQuitting = true;
      autoUpdater.quitAndInstall();
    }
  });
});

autoUpdater.on('error', (err) => {
  log.error('Auto-updater error:', err.message);
});

app.whenReady().then(() => {
  if (isDev) log.info('Running in dev mode');

  createWindow();
  createTray();
  setupGlobalShortcuts();

  if (process.platform === 'darwin') {
    app.dock.setIcon(path.join(__dirname, 'icons', 'icon.png'));
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (tray && !app.isQuitting) return;
  globalShortcut.unregisterAll();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (tray) {
    tray.destroy();
    tray = null;
  }
});
