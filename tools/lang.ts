import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';
import { type LanguageFile, type Said, wordsOf } from '../src/lang/words.ts';

/**
 * Brings the files of all languages up to date: `npm run lang`, whenever something new is said. What has been translated stays, what is
 * new is empty, and what is not said any more goes. It also makes template.json, the empty file that every new language begins with.
 */

const FOLDER = 'src/lang';
const TEMPLATE = 'template.json';

/** What a text becomes whose words change with the number in it, as an example. */
const FORMS: Said = { one: '{n} вагон', few: '{n} вагона', many: '{n} вагонов' };

/** For whoever makes a new one. Most of them do not read Chinese. */
const HOW: LanguageFile[string] = [
  '怎么翻译：把这个文件复制一份，改名成语言的代码，比如 ru.json（俄语）、en.json（英语），放在同一个文件夹里，然后只改那一份。',
  '冒号左边是中文原文，不要动；译文写在右边的引号里。没翻的留空，那里会显示中文。',
  '花括号里的词（{n}、{name}……）显示时会换成数字或名字：译文里要原样保留，位置可以随意挪。竖线 | 后面的是说明，不用翻。',
  '译文里要用引号，就写“ ”或 « »，不要用英文的直引号。按钮上的字尽量短。',
  '“translator”后面写你的名字，会显示在“设置”里，不想写就留空。',
  '单词跟着数字 {n} 变形的，把右边的引号换成下面这样（用你那种语言的形式：zero、one、two、few、many、other）：',
  FORMS,
  '想看效果：npm install，npm run dev，然后在“设置”里换语言。做好以后，把这一个文件发 pull request 就行。',
  'HOW TO TRANSLATE: copy this file and name the copy after your language, such as ru.json (Russian) or en.json (English). Keep it in the same folder and change nothing but the copy.',
  'On the left of each colon is the Chinese text, which has to stay as it is. Write yours between the quotation marks on the right. What is left empty is shown in Chinese.',
  'Words in braces, such as {n} or {name}, become numbers or names. Keep them as they are; they may stand anywhere in your sentence. What follows a | is a note and needs no translation.',
  'Inside of your texts use “ ” or « », never straight quotation marks. Keep the labels of buttons short.',
  'Put your name after "translator" if you want it to be shown in the settings.',
  'Where a word changes with the number {n}, put the forms of your language (zero, one, two, few, many, other) in place of the quotation marks, like those above for 1 вагон, 2 вагона, 5 вагонов.',
  'To see it: npm install, npm run dev, then choose the language under 设置 (settings), the last but one button at the top. Your pull request needs this one file only.',
];

// the code of the page is for vite to read
const { module } = await runnerImport<{ gather(): { texts: Map<string, string[]>; loose: string[] } }>(`./${FOLDER}/gather.ts`);
const { texts, loose } = module.gather();
const all = new Set([...texts.values()].flat());

/** The file of a language with all that is said now, and in it what has been translated by now. */
function fileWith(head: LanguageFile, had: Readonly<Record<string, Said>>): string {
  const body = Object.fromEntries([...texts].map(([heading, those]) => [heading, Object.fromEntries(those.map((text) => [text, had[text] ?? '']))]));
  return `${JSON.stringify({ ...head, ...body }, null, 2)}\n`;
}

writeFileSync(`${FOLDER}/${TEMPLATE}`, fileWith({ how: HOW, translator: '' }, {}));
console.log(`${TEMPLATE}: ${all.size}`);
for (const name of readdirSync(FOLDER)) {
  if (!name.endsWith('.json') || name === TEMPLATE) continue;
  const old = JSON.parse(readFileSync(`${FOLDER}/${name}`, 'utf8')) as LanguageFile;
  const had = wordsOf(old);
  writeFileSync(`${FOLDER}/${name}`, fileWith({ how: HOW, translator: old.translator ?? '' }, had));
  const left = [...all].filter((text) => !had[text]).length;
  const gone = Object.entries(had).filter(([text, said]) => said && !all.has(text));
  console.log(`${name}: ${all.size - left}/${all.size}`);
  // a text that has been changed is a new one, and its translation may still be of use
  for (const [text, said] of gone) console.log(`  - ${text}\n    ${JSON.stringify(said)}`);
}
if (loose.length) console.log(`without t(): ${loose.join(' | ')}`);
