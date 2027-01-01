import { type Paint, paint } from '../../drawing/ink';
import { here } from '../kit/country';
import { P, bars, bicycle, vending } from '../kit/parts';
import { type Folk, dog, figure, folk } from '../kit/people';
import { type Drawing, drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, type Looks, Site, each } from '../kit/site';

/** Small things: people, and what is put up for them along a street and on a platform. */

const { cream, red } = INKS;
const IRON = paint('#5f6a66');
const TILES = paint('#6f7478', 'pantiles');
const STONE = paint('#b5aa94');

const begin = (): Site => new Site().facing(Math.PI);

// ---------------------------------------------------------------------------
// People

const ALONE: readonly Folk[] = ['clerk', 'pupil', 'grandmother', 'photographer', 'stationmaster', 'child', 'parasol', 'farmer', 'worker', 'traveller', 'hiker'];

/** Who, where, and which way they look. */
type Stand = readonly [who: Folk, u: number, w: number, turn: number];
const TOGETHER: Readonly<Record<string, { stands: readonly Stand[]; more?: (b: Site) => void }>> = {
  family: { stands: [['father', -3.4, -0.6, 0.3], ['mother', 3.2, -1, -0.3], ['boy', 0.2, 1.8, 0.1]] },
  pupils: { stands: [['child', -3.6, 1, 0.5], ['child', 0.4, 2.6, -0.2], ['child', 3.4, -0.4, -0.7], ['girl', -0.6, -2.6, 0.2]] },
  queue: { stands: [['clerk', -5.6, 0, 1.4], ['pupil', -2, 0.3, 1.5], ['grandfather', 1.8, -0.2, 1.6], ['traveller', 5.6, 0, 1.4]] },
  chat: { stands: [['grandmother', -2.6, 0, 1], ['mother', 2.4, 0.6, -1.1], ['parasol', 0.4, -4, 0]], more: (b) => dog(b, -4.6, 3, '#c99a62', 0.7) },
  travellers: { stands: [['traveller', -3.2, 1, 0.2], ['hiker', 2.6, 1.8, -0.3], ['photographer', -0.4, -3.6, 0.1]] },
  walk: { stands: [['grandfather', -1.8, 0, 0.4]], more: (b) => dog(b, 2.6, 2, '#efe6d2', 0.5) },
};

// ---------------------------------------------------------------------------
// On the pavement

/** Slats of wood between two ends of cast iron. */
function bench(): Site {
  const b = begin();
  for (const u of [-5.4, 5.4]) b.block(IRON, u - 0.3, u + 0.3, 0, 2.8, -1.4, 1.6, false).block(IRON, u - 0.3, u + 0.3, 2.8, 6.4, -1.9, -1.3, false).block(IRON, u - 0.35, u + 0.35, 4, 4.4, -1.6, 1.6, false);
  return b.afar(2, () => {
    for (const w of [-0.9, 0.2, 1.3]) b.block(P.timber, -6.6, 6.6, 2.8, 3.2, w - 0.45, w + 0.45, false);
    for (const v of [4, 5.3]) b.block(P.timber, -6.6, 6.6, v, v + 0.9, -1.3, -0.95, false);
  }, () => b.block(P.timber, -6.6, 6.6, 2.4, 3.2, -1.35, 1.75, false).block(P.timber, -6.6, 6.6, 3.8, 6.2, -1.5, -0.95, false));
}

/** A pillar with a slot for letters, as they were for a hundred years: red in Japan, green in China. */
function postBox(): Site {
  const b = begin();
  const [coat, dark] = [paint(here('#b8392b', '#2f6b4a', '#b8392b')), paint(here('#8d2b20', '#23523a', '#8d2b20'))];
  b.rod(dark, [0, 0, 0], [0, 1, 0], 1.85, { sides: 14 }).rod(coat, [0, 1, 0], [0, 8.6, 0], 1.55, { sides: 14, casts: true });
  b.rod(dark, [0, 8.6, 0], [0, 9.1, 0], 1.85, { sides: 14 }).ball(coat, 0, 9.1, 0, 1.75, 1.4, 1.75, { round: 14, rows: 6 });
  b.block(dark, -1, 1, 7.4, 8.2, 1.2, 1.95, false).rect(P.dark, -0.75, 0.75, 7.55, 7.85, 2);
  b.drawn(drawing('postbox', 2, 3.4, (pen) => pen.ground('#f1ead6').down(here('ポスト', '信筒', 'POST'), 1, here(3.2, 2.9, 3.2), here(0.95, 1.2, 0.8), here(red, '#2f6b4a', red), { type: 'round', max: 3 }), 22), 0, 3, 1.6);
  return b;
}

const RECYCLE = (): Drawing => drawing('bin:cans', 2.6, 2, (pen) => pen.ground('#e6e2d3').disc(0.8, 1, 0.5, '#4a4641').disc(1.8, 1, 0.5, '#4a4641'), 14);

/** Hot coffee and cold tea, at any hour. */
function vendingMachines(): Site {
  const b = begin();
  b.block(P.concrete, -8, 8, 0, 0.6, -3, 3, false);
  vending(b, -4.2, -2.4, '#c03a2c');
  vending(b, 3, -2.4, '#e9e4d6');
  b.block(paint('#7f9aa8'), 6.7, 7.9, 0.6, 7, -1.8, 1.4, false);
  b.at(7.3, 4.6, 1.45, () => b.drawn(RECYCLE(), 0, 0, 0, 1.1, 1.4));
  return b;
}

/** Hardly anybody goes in any more. */
function phoneBox(): Site {
  const b = begin();
  const [frame, pane] = [paint('#b9bab0'), paint('#a9bcb9', 'bare', 0.6)];
  b.block(P.concrete, -3.5, 3.5, 0, 0.6, -3.5, 3.5, false).block(paint('#b5402f'), -3.4, 3.4, 15.4, 17, -3.4, 3.4);
  for (const [u, w] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.block(frame, u - 0.3, u + 0.3, 0.6, 15.4, w - 0.3, w + 0.3, false);
  b.rect(pane, -2.7, 2.7, 1, 15.4, -2.95);
  b.block(paint('#5f9468'), -1.4, 1.4, 6.6, 10.4, -2.8, -1.2, false).block(P.dark, -1.9, -1.5, 7, 10, -2.2, -1.4, false).block(frame, -2.6, 2.6, 5.6, 6.1, -2.9, -0.8, false);
  for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    b.at(0, 0, 0, () => {
      for (const v of [1.2, 8]) b.rect(frame, -2.8, 2.8, v, v + 0.35, 3.05);
      b.drawn(drawing('phone', 5, 1.2, (pen) => pen.ground('#b5402f').text(here('公衆電話', '公用电话', 'TELEPHONE'), 2.5, 0.6, 0.95, cream, { type: 'round', max: 4.6 })), 0, 15.6, 3.45);
    }, turn);
  }
  return b;
}

const COLOURS = ['#b8432f', '#4c6d86', '#d9b04a', '#5f7a5a', '#8d9089', '#a86a8a', '#cf7a3c', '#e2dccb'];

/** Left where there is a sign that forbids it. */
function bicycles(): Site {
  const b = begin();
  // there is no pavement under them here
  b.at(0, -0.5, 0, () => {
    for (let i = 0; i < 5; i++) bicycle(b, -9.4 + i * 4.6, 0, COLOURS[(i * 3) % COLOURS.length], -0.7);
  });
  return b;
}

/** A roof over the bicycles of all who take the train. */
function cycleShed(): Site {
  const b = new Site();
  const [steel, roof] = [paint('#8b9a94'), paint('#7f9aa0', 'ribs')];
  b.facing(0).block(P.pavement, -32, 32, 0, 0.6, -10, 10, false);
  b.facing(Math.PI);
  for (const u of [-30, -10, 10, 30]) {
    b.block(steel, u - 0.5, u + 0.5, 0.6, 15.6, -8.6, -7.6, false).rod(steel, [u, 15.4, -8], [u, 17.4, 8.6], 0.42, { sides: 5 }).rod(steel, [u, 9, -8], [u, 16, -1.6], 0.35, { sides: 5 });
  }
  // the roof bends down at the back
  const line: [w: number, v: number][] = [[-9.8, 14.4], [-8.2, 15.9], [0, 17.2], [9.8, 18]];
  for (let i = 0; i < 3; i++) {
    const [[w0, v0], [w1, v1]] = [line[i], line[i + 1]];
    b.facet(roof, [[-32, v1, w1], [-32, v0, w0], [32, v0, w0], [32, v1, w1]].map((p) => p as [number, number, number]).reverse()).facet(roof, [[-32, v1 - 0.4, w1], [-32, v0 - 0.4, w0], [32, v0 - 0.4, w0], [32, v1 - 0.4, w1]].map((p) => p as [number, number, number]));
  }
  b.block(steel, -32, 32, 17.4, 18.1, 9.4, 9.9, false);
  bars(b, steel, -29, 29, 0.6, 9, -7.9, 10, 0.3);
  for (let i = 0; i < 13; i++) if (i !== 4 && i !== 10) bicycle(b, -28.4 + i * 4.7, 0.6, COLOURS[(i * 5) % COLOURS.length], 1.57 + ((i % 3) - 1) * 0.06);
  b.block(steel, 26.6, 31.4, 9.4, 13.4, -7.4, -7, false).drawn(drawing('sign:cycles', 4.6, 3.8, (pen) => pen.ground('#2f6496').text(here('駐輪場', '存车处', 'CYCLES'), 2.3, 1.9, 1.3, cream, { type: 'round', max: 4.2 })), 29, 9.5, -6.95);
  return b;
}

// ---------------------------------------------------------------------------
// Fences and walls, in lengths of 50 mm

const FENCES: Looks = {
  boards: () => {
    const b = begin();
    const [wood, post] = [paint('#94785a', 'ribs'), paint('#6f573f')];
    b.block(wood, -25, 25, 0.8, 7.4, -0.3, 0.3, false);
    for (const v of [2, 5.8]) b.block(post, -25, 25, v, v + 0.6, -0.8, -0.3, false);
    for (const u of [-24.4, -12.2, 0, 12.2, 24.4]) b.block(post, u - 0.6, u + 0.6, 0, 8, -1.4, -0.3, false);
    return b;
  },
  pickets: () => {
    const b = begin();
    return b.afar(2, () => {
      for (const v of [2, 5]) b.block(P.white, -25, 25, v, v + 0.6, -0.5, 0, false);
      for (let i = 0; i < 25; i++) {
        const u = -24 + i * 2;
        b.prism(P.white, [[u - 0.6, 0.4], [u + 0.6, 0.4], [u + 0.6, 6.4], [u, 7.4], [u - 0.6, 6.4]], 0, 0.35, false);
      }
    }, () => b.block(P.white, -24.8, 24.8, 0.4, 7, -0.4, 0.4, false));
  },
  bamboo: () => {
    const b = begin();
    const [cane, tie] = [paint('#b9a765', 'ribs'), paint('#4a4036')];
    b.block(cane, -25, 25, 0.3, 7.6, -0.3, 0.3, false);
    for (const v of [1.6, 4, 6.6]) {
      b.rod(paint('#a3914f'), [-25, v, 0.6], [25, v, 0.6], 0.4, { sides: 6 }).rod(paint('#a3914f'), [-25, v, -0.6], [25, v, -0.6], 0.4, { sides: 6 });
      for (let i = 0; i < 8; i++) b.block(tie, -22 + i * 6.3, -21.4 + i * 6.3, v - 0.5, v + 0.5, -1.05, 1.05, false);
    }
    for (const u of [-24.3, 0, 24.3]) b.rod(paint('#8a7a4c'), [u, 0, 0], [u, 8, 0], 0.7, { sides: 8 });
    return b;
  },
  rails: () => {
    const b = begin();
    for (const u of [-24, -12, 0, 12, 24]) b.rod(paint('#7b6248'), [u, 0, 0], [u, 7, 0], 0.7, { sides: 7 });
    for (const v of [2.8, 5.8]) b.rod(paint('#8d7252'), [-25, v, 0], [25, v, 0], 0.5, { sides: 6 });
    return b;
  },
};

/** A wall in the thickness of w from −1.4 to 1.4, between what it stands on and what covers it. */
function wall(coat: Paint, low: number, high: number, make: (b: Site) => void): Site {
  const b = begin();
  b.block(coat, -25, 25, low, high, -1.2, 1.2);
  make(b);
  return b;
}

const WALLS: Looks = {
  /** Round temples and old houses. */
  plaster: () =>
    wall(paint('#ebe3cf'), 2, 8.5, (b) => {
      b.block(STONE, -25, 25, 0, 2, -1.6, 1.6, false);
      b.block(TILES, -25, 25, 8.5, 9, -2.4, 2.4, false).at(0, 0, 0, () => b.prism(TILES, [[-2.4, 9], [2.4, 9], [0, 11]], -25, 25), Math.PI / 2);
      b.rod(TILES, [-25, 11.1, 0], [25, 11.1, 0], 0.7, { sides: 6 });
      for (const w of [1.25, -1.25]) for (const u of [-18.6, -6.2, 6.2, 18.6]) b.at(0, 0, 0, () => b.rect(P.brown, u - 0.4, u + 0.4, 2, 8.6, 1.25), w > 0 ? 0 : Math.PI);
    }),
  bricks: () => wall(paint('#a9644c', 'bricks'), 1.4, 10, (b) => {
    b.block(STONE, -24, 24, 10, 10.9, -1.7, 1.7, false).block(STONE, -24, 24, 0, 1.4, -1.6, 1.6, false);
    for (const u of [-24, 0, 24]) b.block(paint('#a9644c', 'bricks'), u - 1, u + 1, 0, 11, -1.8, 1.8, false).block(STONE, u - 1, u + 1, 11, 11.8, -2, 2, false);
  }),
  concrete: () => wall(P.concrete, 0, 10.4, (b) => {
    for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) b.block(paint('#a59c8a'), Math.max(-25, -25 + i * 10 - 0.5), Math.min(25, -25 + i * 10 + 0.5), 0, 10.4, s > 0 ? 1.2 : -1.6, s > 0 ? 1.6 : -1.2, false);
    b.block(paint('#a59c8a'), -25, 25, 10.4, 11, -1.5, 1.5, false);
  }),
};

export const STREET_FURNITURE: Kinds = {
  person: each(ALONE, (who) => {
    const b = begin();
    figure(b, 0, who === 'photographer' ? -2 : 0, folk(who));
    return b;
  }),
  people: each(Object.keys(TOGETHER), (name) => {
    const b = begin();
    const { stands, more } = TOGETHER[name];
    for (const [who, u, w, turn] of stands) figure(b, u, w, folk(who), turn);
    more?.(b);
    return b;
  }),
  bench: { '': bench },
  'post-box': { '': postBox },
  'vending-machine': { '': vendingMachines },
  'phone-box': { '': phoneBox },
  bicycles: { '': bicycles },
  'cycle-shed': { '': cycleShed },
  'wooden-fence': FENCES,
  wall: WALLS,
};
