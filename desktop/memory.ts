import { app, ipcMain } from 'electron';
import type { ProcessUse } from './bridge.d.ts';

/**
 * Tells the page how much memory each of the processes takes up that the application consists of.
 * What they share is counted for each of them, except on Windows, which can tell what they have for
 * themselves. Call once, when the application is ready.
 */
export function serveMemoryUse(): void {
  ipcMain.handle('memory:processes', (): ProcessUse[] =>
    app.getAppMetrics().map(({ type, memory: { privateBytes, workingSetSize } }) => ({ type, bytes: 1024 * (privateBytes ?? workingSetSize) })),
  );
}
