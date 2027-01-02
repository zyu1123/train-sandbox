import { dirname, extname, join } from 'node:path';
import { BrowserWindow, Menu, app, dialog, nativeTheme, screen, session } from 'electron';
import { serveLayouts } from './layouts.ts';
import { serveMemoryUse } from './memory.ts';
import { macMenu } from './menu.ts';
import { serveModels } from './models.ts';
import { PAGE, servePage } from './page.ts';
import { choosePlace, placeFor } from './places.ts';
import { serveWords, t } from './words.ts';

/**
 * The application: one window, and the sandbox in it. Electron brings the browser that draws it,
 * so whoever plays has nothing to install, and nothing is fetched from the net.
 */

const mac = process.platform === 'darwin';

/** The colour of the page (`--page` in base.css), for the moment before it is there. */
const PAPER = '#e2d6b8';

/** The least room in which all the controls still fit. */
const LEAST = { width: 1040, height: 660 };

// In a folder whose name stays, whatever the application is called one day: the table on which somebody builds is in it.
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', join(app.getPath('appData'), 'train-sandbox'));

// Where a computer has two graphics cards, as many notebooks do, Chromium would take the weaker one to save power.
app.commandLine.appendSwitch('force_high_performance_gpu');

/** One side of the window to begin with: nine tenths of the screen, but all of a small one. */
const roomy = (whole: number, enough: number): number => Math.round(Math.max(Math.min(whole, enough), whole * 0.9));

function openWindow(): void {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const window = new BrowserWindow({
    // Electron remembers under this name where the window was and how large
    name: 'sandbox',
    windowStatePersistence: true,
    width: roomy(width, 1440),
    height: roomy(height, 900),
    // unless the whole screen is smaller
    minWidth: Math.min(LEAST.width, width),
    minHeight: Math.min(LEAST.height, height),
    backgroundColor: PAPER,
    show: false,
    // no checking of spelling: there is nothing to write, and on Windows it would fetch a dictionary
    webPreferences: { spellcheck: false, preload: join(import.meta.dirname, 'bridge.cjs') },
  });
  window.once('ready-to-show', () => window.show());

  // The page leads nowhere but to itself, when it begins anew, and a file dropped on it must not take its place.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => {
    if (event.url !== PAGE) event.preventDefault();
  });

  // On a Mac the menu and the green button do this.
  if (!mac) {
    window.webContents.on('before-input-event', (event, { type, key }) => {
      if (type !== 'keyDown' || key !== 'F11') return;
      window.setFullScreen(!window.isFullScreen());
      event.preventDefault();
    });
  }
  void window.loadURL(PAGE);
}

/**
 * The version for a Mac with an Intel chip opens on the others too, but there it is so slow that it seems broken.
 * Returns whether somebody would rather leave than wait. What they have built is there for the other version as well.
 */
async function leavesWrongVersion(): Promise<boolean> {
  if (!mac || !app.runningUnderARM64Translation) return false;
  const { response } = await dialog.showMessageBox({
    message: t('这一份是给 Intel 芯片的 Mac 用的'),
    detail: t('你的 Mac 是苹果芯片，用这一份会慢很多。请换成文件名里有 AppleSilicon 的那一份，搭好的沙盘会留着。'),
    buttons: [t('退出'), t('仍然打开')],
    cancelId: 0,
  });
  return response === 0;
}

/** Has what the page keeps written to the disk. Chromium puts that off, for a minute when there is much of it. */
const writeDown = (): void => session.defaultSession.flushStorageData();

/** The files that the page makes, by how their names end. */
const FILES: Record<string, () => string> = {
  json: () => t('火车沙盘的布局'), csv: () => t('零件清单（表格）'), tsm: () => t('火车沙盘的模型'), zip: () => t('布局和它的模型'), mp4: () => t('录像'), webm: () => t('录像'),
};

/** A layout that is sent out becomes a file, and so do the list of its parts and one's own models. Whoever sends one says where, beginning with where the last one went. */
function askWhere(): void {
  session.defaultSession.on('will-download', (_, item) => {
    const name = item.getFilename();
    const ending = extname(name).slice(1);
    const folder = placeFor('files') ?? app.getPath('documents');
    item.setSaveDialogOptions({ defaultPath: join(folder, name), filters: [{ name: FILES[ending]?.() ?? ending, extensions: [ending] }] });
    item.once('done', (_, how) => {
      if (how === 'completed') choosePlace('files', dirname(item.getSavePath())).catch(() => undefined);
    });
  });
}

/** Two windows would write over each other's table, so a second start only shows the first one. */
function showWindow(): void {
  const [window] = BrowserWindow.getAllWindows();
  if (window?.isMinimized()) window.restore();
  window?.focus();
}

async function start(): Promise<void> {
  // the frame of the window too: nothing here is dark
  nativeTheme.themeSource = 'light';
  const showMenu = (): void => Menu.setApplicationMenu(mac ? macMenu() : null);
  serveWords(showMenu);
  showMenu();
  if (await leavesWrongVersion()) return app.quit();
  servePage();
  serveLayouts();
  serveModels();
  serveMemoryUse();
  askWhere();
  openWindow();
  // so that a power cut costs no more than the last few pieces of track
  setInterval(writeDown, 10_000);
}

if (app.requestSingleInstanceLock()) {
  // the name under which the installer enters it, or the taskbar of Windows takes it for another application
  app.setAppUserModelId('io.github.zyu1123.train-sandbox');
  app.on('second-instance', showWindow);
  app.on('window-all-closed', () => app.quit());
  // where the trains stopped is only known as the page closes
  app.on('will-quit', writeDown);
  // not awaited: Electron is not ready before this file has been read to its end
  void app.whenReady().then(start);
} else {
  app.quit();
}
