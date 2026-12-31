import { type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'cn-fontsource-yozai-regular/font.css';
import { expose } from './app/debug';
import { sim } from './app/fleet';
import { useStore } from './app/store';
import { startAutosave } from './app/store/autosave';
import { language, t } from './lang';
import { startSound } from './sound';
import { App } from './ui/App';
import { NoPicture } from './ui/NoPicture';
import './ui/styles/index.css';

document.documentElement.lang = language;
// it decides by whose hand the letters are, see base.css
document.documentElement.dataset.script = new Intl.Locale(language).maximize().script;
document.title = t('火车沙盘');
globalThis.languages?.speak(language);

const show = (what: ReactNode): void => createRoot(document.getElementById('root')!).render(<StrictMode>{what}</StrictMode>);

// three.js needs a graphics card, or something that does its work
if (document.createElement('canvas').getContext('webgl2')) {
  startAutosave();
  void useStore.getState().lookAgain();
  startSound();
  expose({ useStore, sim });
  show(<App />);
} else {
  show(<NoPicture />);
}
