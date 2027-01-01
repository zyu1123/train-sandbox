// Runs before the page does, and hands it what is described in bridge.d.ts. It has to be CommonJS:
// a window that is shut off from the system, as this one is, can load nothing else here.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('layoutFolder', {
  read: () => ipcRenderer.invoke('layouts:read'),
  // the page waits for these two: when it says that a layout has been put away, it has been
  write: (name, text, old) => ipcRenderer.sendSync('layouts:write', name, text, old),
  remove: (name) => ipcRenderer.sendSync('layouts:remove', name),
  move: () => ipcRenderer.invoke('layouts:move'),
  show: () => ipcRenderer.send('layouts:show'),
});

contextBridge.exposeInMainWorld('modelFolder', {
  // it has to know what may be on the table before it puts anything there
  all: ipcRenderer.sendSync('models:all'),
  read: (file) => ipcRenderer.invoke('models:read', file),
  write: (name, bytes, old) => ipcRenderer.invoke('models:write', name, bytes, old),
  remove: (file) => ipcRenderer.invoke('models:remove', file),
  show: () => ipcRenderer.send('models:show'),
});

contextBridge.exposeInMainWorld('languages', {
  // it has to know before it says anything
  system: ipcRenderer.sendSync('languages:system'),
  speak: (language) => ipcRenderer.send('languages:speak', language),
});

contextBridge.exposeInMainWorld('memoryUse', {
  scripts: () => process.getHeapStatistics().usedHeapSize * 1024,
  processes: () => ipcRenderer.invoke('memory:processes'),
});
