import { parseSync } from 'vite';
import { MADE_BEDS, PIECES, type System, getDef, madeId } from '../core/pieces';
import { SAMPLES } from '../core/samples';
import { COUNTRIES, GROUPS, SIDINGS, TRAINS } from '../data/trains';
import { classOf } from '../ui/labels';
import { SHELVES } from '../ui/scenery';
import { trackName } from '../ui/trackNames';

/**
 * Everything that is said, for those who put it into another language: `npm run lang` makes the files for them out of it. Most of it is
 * written where it is said, inside of `t(…)`. The names of things are in tables, and are handed to `t` one by one.
 */

const TRACK = [
  ...PIECES,
  ...(Object.keys(MADE_BEDS) as System[]).flatMap((system) => MADE_BEDS[system].flatMap((bed) => [getDef(madeId(system, { length: 100 }, bed)), getDef(madeId(system, { radius: 280, angle: 30 }, bed))])),
].map((def) => trackName(def)[0]);
const SCENERY = SHELVES.flatMap(({ parts }) => parts.flatMap(({ name, detail = '' }) => [name, detail]));
const SHED = [...COUNTRIES, ...COUNTRIES.flatMap((country) => GROUPS[country] ?? []), ...TRAINS.map(({ family }) => family), ...SIDINGS];
const TYPES = TRAINS.flatMap((type) => [
  ...[type.name, classOf(type), type.about],
  ...type.liveries.map(({ name }) => name),
  ...[type.cars, ...type.liveries].flatMap(({ runs = [] }) => runs.map(({ note = '' }) => note)),
]);
const GOODS = TRAINS.flatMap(({ goods }) => (goods ? [...goods.makeUps.map(({ name }) => name), ...goods.wagons.flatMap(({ name, detail }) => [name, detail])] : []));

/** The headings of a language file, and what is under each of them: what is said in some files, or what is in a table. */
const HEADINGS: readonly [heading: string, from: RegExp, table?: readonly string[]][] = [
  ['顶栏和设置 · top bar and settings', /^ui\/(TopBar|Settings|Sound|Weather)\./],
  ['底部的操作提示 · hints at the bottom', /^ui\/HintBar\./],
  ['弹出的消息 · messages', /^(app\/|ui\/(horn|useKeyboard)\.)/],
  ['控制器 · controller', /^ui\/(Controller|CarsStepper|TrainNumbers)\./],
  ['零件盒 · parts box', /^ui\/(parts\/|labels\.)/, SHELVES.map(({ name }) => name)],
  ['轨道零件 · pieces of track', /^$/, TRACK],
  ['场景 · scenery', /^$/, SCENERY],
  ['车库 · train shed', /^ui\/shed\//, SHED],
  ["自己的模型 · models of one's own", /^(ui|scene)\/own\//],
  ['布局 · layouts', /^ui\/layouts\//],
  ['示例布局 · sample layouts', /^$/, SAMPLES.flatMap(({ name, about }) => [name, about])],
  ['清单与检查 · parts list and check', /^ui\/ledger\//],
  ['其他 · the rest of the page', /^(ui|scene|lang)\/[^/]+$/],
  ['程序窗口 · menus and windows of the application', /^desktop\//],
  ['列车 · trains', /^$/, TYPES],
  ['货车 · wagons', /^$/, GOODS],
  ['性能监控（F3）· performance monitor', /^ui\/monitor\//],
];

/** The code in which something is said. That of the tables is not in here, nor what is painted on the models. */
const CODE: Record<string, string> = import.meta.glob(
  ['../{app,ui,lang}/**/*.{ts,tsx}', '../scene/*.tsx', '../scene/own/*.ts', '../main.tsx', '../../desktop/*.ts', '!**/*.test.ts', '!./gather.ts', '!../ui/{scenery/*,trackNames.ts}'],
  { query: '?raw', import: 'default', eager: true },
);

/** Chinese, or else Japanese, in which some of the wagons have their names. */
const CHINESE = /[\u3040-\u30ff\u3400-\u9fff]/;

interface Node {
  type: string;
  [part: string]: unknown;
}
const isNode = (part: unknown): part is Node => typeof (part as Node | null)?.type === 'string';

/** A text that is written as it is, or nothing if it is put together. */
function textOf({ type, value, quasis }: Node): string | undefined {
  if (type === 'TemplateLiteral') return (quasis as { value: { cooked: string } }[]).map((part) => part.value.cooked).join('{…}');
  return type === 'JSXText' || type === 'Literal' ? (typeof value === 'string' ? value : undefined) : undefined;
}

/** All that is said in a piece of code, and what is written in Chinese there without `t`. */
function heard(name: string, code: string): { said: string[]; loose: string[] } {
  const [said, loose]: [string[], string[]] = [[], []];
  const listen = (part: unknown, isSaid: boolean): void => {
    if (Array.isArray(part)) for (const one of part) listen(one, isSaid);
    if (!isNode(part)) return;
    const text = textOf(part);
    if (text !== undefined && isSaid) said.push(text);
    else if (text !== undefined && CHINESE.test(text)) loose.push(text.trim());
    const isSaying = part.type === 'CallExpression' && isNode(part.callee) && part.callee.name === 't';
    for (const [key, below] of Object.entries(part)) {
      if (isSaying && key === 'arguments') (below as unknown[]).forEach((one, i) => listen(one, !i));
      // one text or another may be said, but not what that depends on
      else listen(below, isSaid && key !== 'test');
    }
  };
  listen(parseSync(name, code).program, false);
  return { said, loose };
}

/** Everything that is said, under its headings and each text once; what is said where no heading looks; and what is written in Chinese somewhere else in the code. */
export function gather(): { texts: Map<string, string[]>; strays: string[]; loose: string[] } {
  const files = Object.entries(CODE).map(([path, code]) => ({ name: path.replace(/^(\.\.\/)+|^\.\//, (way) => (way === './' ? 'lang/' : '')), ...heard(path, code) }));
  const had = new Set<string>();
  const texts = new Map(
    HEADINGS.map(([heading, from, table = []]) => {
      const here = [...files.filter(({ name }) => from.test(name)).flatMap(({ said }) => said), ...table.filter((text) => CHINESE.test(text))];
      return [heading, here.filter((text) => text && !had.has(text) && had.add(text))];
    }),
  );
  const strays = files.flatMap(({ said }) => said).filter((text) => text && !had.has(text));
  return { texts, strays, loose: files.flatMap(({ loose }) => loose) };
}
