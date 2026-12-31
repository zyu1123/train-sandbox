import subsetFont from 'subset-font';
import type { Plugin } from 'vite';

/** The characters that a piece of the built app can show, written out or by their numbers. */
function* writtenIn(text: string): Generator<number> {
  for (const c of text) yield c.codePointAt(0)!;
  for (const [, a, b, c] of text.matchAll(/\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2}))/gi)) yield Number.parseInt(a ?? b ?? c, 16);
}

const hex = (point: number): string => `U+${point.toString(16)}`;

/**
 * Whoever gives a layout a name may write anything. The names of the files that hold the more common Chinese characters begin like this,
 * and besides them it takes the letters, the figures and the Japanese syllables.
 */
const COMMON = /^L[12]_/;
const LETTERS: [from: number, to: number][] = [[0x20, 0x7e], [0x3041, 0x30fe]];
/** Another font has these, see base.css. */
const isCyrillic = (point: number): boolean => point >= 0x400 && point <= 0x52f;

/**
 * The handwriting font has twenty thousand characters in 258 files, 7 MB of them. The app shows about a thousand. Those are packed
 * inside the style sheet, which makes 0.5 MB. Nothing needs to be done when new words are written: every build looks for them again.
 * Files with common characters, 3 MB of them, are left beside it, and read when somebody writes something that the app does not say itself.
 * While developing, the whole font is there.
 */
export function handwriting(family: string): Plugin {
  return {
    name: 'handwriting',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const parts = Object.values(bundle);
      const written = new Set(parts.flatMap((part) => (part.type === 'chunk' ? [...writtenIn(part.code)] : [])).filter((point) => !isCyrillic(point)));
      const fonts = new Map(parts.flatMap((part) => (part.type === 'asset' && part.fileName.endsWith('.woff2') ? [[part.fileName.split('/').pop()!, part]] : [])));

      for (const sheet of parts) {
        if (sheet.type !== 'asset' || !sheet.fileName.endsWith('.css')) continue;
        const css = String(sheet.source);
        const beside: string[] = [];
        const rules = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(([rule]) => rule).filter((rule) => rule.includes(family));
        const kept = await Promise.all(
          rules.map(async (rule) => {
            // vite has put the smallest files into the style sheet already
            const [, inline, name] = rule.match(/url\(["']?(?:data:[^,]*,([^"')]+)|[^"')]*?([^/"')]+))["']?\)/)!;
            const file = fonts.get(name);
            const source = file ? Buffer.from(file.source) : Buffer.from(inline, 'base64');
            const spans = rule.match(/unicode-range:([^;}]+)/i)![1].split(',').map((span) => span.trim().slice(2).split('-').map((n) => Number.parseInt(n, 16)));
            if (COMMON.test(name ?? '') || spans.some(([from, to = from]) => LETTERS.some(([a, b]) => from <= b && to >= a))) beside.push(rule);
            else if (file) delete bundle[file.fileName];
            // in their own order, so that the same characters make the same file wherever in the app they are written
            const points = spans.flatMap(([from, to = from]) => [...written].filter((point) => point >= from && point <= to)).sort((a, b) => a - b);
            if (!points.length) return '';
            const [font, none] = await Promise.all([String.fromCodePoint(...points), ''].map((text) => subsetFont(source, text, { targetFormat: 'woff2' })));
            // the ranges of the files overlap, and a character is only in one of them
            if (font.length <= none.length) return '';
            return `@font-face{font-family:${family};src:url(data:font/woff2;base64,${font.toString('base64')})format("woff2");unicode-range:${points.map(hex)}}`;
          }),
        );
        // of two rules for the same character the later one counts, so that a file is only read for what is not in here
        sheet.source = beside.join('') + kept.join('') + rules.reduce((left, rule) => left.replace(rule, ''), css);
      }
    },
  };
}
