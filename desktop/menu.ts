import { Menu, app } from 'electron';
import { t } from './words.ts';

/**
 * The menu bar of a Mac; on Windows there is none. Without the part for editing nothing could be
 * copied into the name of a layout. It has no "undo", although the page has: a menu would take ⌘Z
 * for itself, and the page would never hear of it.
 */
export function macMenu(): Menu {
  const name = t('火车沙盘');
  return Menu.buildFromTemplate([
    {
      label: app.name,
      submenu: [
        { role: 'about', label: t('关于{name}', { name }) },
        { type: 'separator' },
        { role: 'hide', label: t('隐藏{name}', { name }) },
        { role: 'hideOthers', label: t('隐藏其他') },
        { role: 'unhide', label: t('全部显示') },
        { type: 'separator' },
        { role: 'quit', label: t('退出{name}', { name }) },
      ],
    },
    {
      label: t('编辑'),
      submenu: [
        { role: 'cut', label: t('剪切') },
        { role: 'copy', label: t('拷贝') },
        { role: 'paste', label: t('粘贴') },
        { role: 'selectAll', label: t('全选') },
      ],
    },
    {
      label: t('窗口'),
      role: 'window',
      submenu: [
        { role: 'minimize', label: t('最小化') },
        { role: 'zoom', label: t('缩放') },
        { role: 'togglefullscreen', label: t('全屏') },
        { type: 'separator' },
        { role: 'close', label: t('关闭窗口') },
      ],
    },
  ]);
}
