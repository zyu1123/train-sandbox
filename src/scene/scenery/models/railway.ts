import * as THREE from 'three';
import { getSceneryDef } from '../../../core/scenery';
import { Assembly, bar, box, rod } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { withStandIns } from '../../drawing/makeup';
import { container as longBox } from '../../trains/china/wagons/containers';
import { BOX, container } from '../../trains/japan/wagons/containers';
import { here } from '../kit/country';
import { P, airCon, bars, bush, gable, hip, parapet, sash } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, Site, type Spot, each } from '../kit/site';
import { NAME, ROMAN } from '../kit/station';

/** What a railway puts up along its line, besides stations. */

const { red, cream, navy } = INKS;
const BRICK = paint('#a9644c', 'bricks');
const BRICK_DARK = paint('#8d5441');
const STONE = paint('#b9ae98');
const RUST = paint('#87604b');
const GIRDER = paint('#7f8b86');

// ---------------------------------------------------------------------------
// Containers waiting for a train

/** How many are piled on each of the four spots, and which: the letters stand for the kinds. */
const STACKS = ['rr|rb|r|gr', 'rw|rr|gr|b', 'r|rr|br|rg', 'bb|r|rr|rw', 'r||rg|r'];
const CONTAINERS: Record<string, string> = { r: 'red', b: 'blue', w: 'white', g: 'green' };

function containers(plan: string): Assembly {
  const kit = new Assembly();
  plan.split('|').forEach((pile, spot) => {
    [...pile].forEach((letter, level) => {
      const at = new THREE.Matrix4().makeRotationY((spot + level) % 2 ? Math.PI : 0);
      at.setPosition((spot % 2 ? 1 : -1) * (BOX.length / 2 + 0.5), level * (BOX.height + 0.1), (spot < 2 ? -1 : 1) * (BOX.width / 2 + 0.5));
      kit.include(container(CONTAINERS[letter]), at);
    });
  });
  return kit;
}

/** In China they are longer than those of Japan: two rows of them, up to two high. */
const LONG_STACKS = ['br|r', 'wb|rw', 'r|bb', 'rw|br', 'b|wr'];

function longContainers(plan: string): Assembly {
  const kit = new Assembly();
  plan.split('|').forEach((pile, row) => {
    [...pile].forEach((letter, level) => {
      const at = new THREE.Matrix4().makeRotationY((row + level) % 2 ? Math.PI : 0);
      kit.include(longBox(CONTAINERS[letter]), at.setPosition((row ? 1.4 : -1.4) * (level ? -0.6 : 1), level * 16.3, row ? 8.1 : -8.1));
    });
  });
  return kit;
}

// ---------------------------------------------------------------------------
// Masts and signs

function mast(): Assembly {
  // Its arm reaches out over the rails, towards -z, as far as the middle of the track.
  const reach = getSceneryDef('pole').trackside?.offset ?? 0;
  return new Assembly()
    .add(paint('#aaa69c'), withStandIns(rod(1, 50, 'y', 0, 25, 0, 9, 0.75), [{ from: 2, solid: box(1.9, 50, 1.9, 0, 25, 0) }]))
    .add(paint('#6f7477'), bar([0, 44, 0], [0, 44, -reach - 1.5], 0.45), bar([0, 48.5, 0], [0, 44.2, -reach * 0.66], 0.35))
    .add(paint('#6f7477'), bar([0, 44, -reach], [0, 40, -reach], 0.3), box(0.3, 0.3, 2.2, 0, 40, -reach))
    .add(paint('#e3ded0'), rod(0.55, 1.4, 'z', 0, 44, -1.9, 8), rod(0.55, 1.4, 'z', 0, 47.4, -1.6, 8));
}

/** A sign for the drivers of trains that have it on their left. */
function lineSign(make: (b: Site) => void): Site {
  const b = new Site();
  // whoever faces the rails has the train come from the left
  b.facing(Math.PI / 2);
  make(b);
  return b;
}

const WHITE_POST = paint('#ebe5d4');
const plate = (name: string, width: number, height: number, draw: (pen: SignPen) => void) => drawing(`line:${name}`, width, height, draw, 16);
const inkOn = (pen: SignPen, text: string, x: number, y: number, size: number, ink = '#2e2925'): SignPen => pen.text(text, x, y, size, ink, { type: 'latin' });

/** The signs along a line, by what they tell. */
const LINE_SIGNS: Record<string, () => Site> = {
  /** How far it is from where the line begins. */
  distance: () =>
    lineSign((b) => {
      b.block(STONE, -1.1, 1.1, 0, 0.6, -1.1, 1.1, false).block(WHITE_POST, -0.7, 0.7, 0.6, 9.4, -0.7, 0.7, false);
      for (const turn of [0, Math.PI]) {
        b.at(0, 5.2, 0, () => b.board(plate('km', 3.4, 4.6, (pen) => inkOn(inkOn(pen.ground('#f3eddc').frame(0.1, 3.3, 0.1, 4.5, 0.16, '#2e2925'), '12', 1.7, 3, 2.1), '½', 1.7, 1.15, 1.3)), WHITE_POST, 0, 0, 0.5, 0.3), turn);
      }
    }),
  /** How steep it is from here on, both ways. */
  gradient: () =>
    lineSign((b) => {
      b.block(STONE, -1.1, 1.1, 0, 0.6, -1.1, 1.1, false).block(WHITE_POST, -0.6, 0.6, 0.6, 10.6, -0.6, 0.6, false);
      for (const turn of [0, Math.PI]) {
        b.at(0, 0, 0, () => {
          b.at(0.4, 7.4, 0.6, () => b.at(2.2, 0, 0, () => b.block(paint('#38332e'), -2.4, 2.4, 0, 1.7, 0, 0.35, false).drawn(plate('up', 4.4, 1.4, (pen) => inkOn(pen.ground('#38332e'), '25', 2.4, 0.7, 1.25, '#f3eddc')), 0, 0.15, 0.4)));
          b.at(-2.6, 5.2, 0.6, () => b.block(WHITE_POST, -2.4, 2.4, 0, 1.7, 0, 0.35, false).drawn(plate('level', 4.4, 1.4, (pen) => inkOn(pen.ground('#f3eddc'), here('L', '平', 'L'), 2, 0.7, 1.25)), 0, 0.15, 0.4));
        }, turn);
      }
    }),
  /** Blow the whistle: a cross in Japan, and elsewhere the word for it, or how it begins. */
  whistle: () =>
    lineSign((b) => {
      b.block(STONE, -1, 1, 0, 0.6, -1, 1, false).rod(P.steel, [0, 0.6, 0], [0, 13.6, 0], 0.35, { sides: 7 });
      b.board(plate('whistle', 4.6, 4.6, (pen) => {
        pen.ground(here('#e9b93a', '#f3eddc', '#f3eddc')).frame(0.1, 4.5, 0.1, 4.5, 0.18, '#2e2925');
        const word = here(null, '鸣', 'W');
        if (word) pen.text(word, 2.3, 2.3, 3.3, '#2e2925', { type: 'plain' });
        else for (const s of [-1, 1]) pen.line([[2.3 - 1.3 * s, 1], [2.3 + 1.3 * s, 3.6]], 0.62, '#2e2925');
      }), P.steel, 0, 8.6, 0.3, 0.35);
    }),
  /** No faster than this. */
  limit: () =>
    lineSign((b) => {
      b.block(STONE, -1, 1, 0, 0.6, -1, 1, false).rod(P.steel, [0, 0.6, 0], [0, 13, 0], 0.35, { sides: 7 });
      b.board(plate('limit', 4.8, 4.8, (pen) => inkOn(pen.ground('#f0c33c').frame(0.1, 4.7, 0.1, 4.7, 0.22, '#2e2925'), '65', 2.4, 2.4, 3)), P.steel, 0, 8, 0.3, 0.35);
    }),
};

// ---------------------------------------------------------------------------
// Buildings beside the track

/** Works on all four walls of a house in turn: its front, its right side, its back and its left side, with the half width of each. */
function around(b: Site, x: number, z: number, make: (half: number, side: number) => void, v = 0, w0 = 0): void {
  [[Math.PI, 0, -z, x], [-Math.PI / 2, -x, 0, z], [0, 0, z, x], [Math.PI / 2, x, 0, z]].forEach(([turn, fx, fz, half], side) => {
    b.facing(turn, fx, v, fz + w0);
    make(half, side);
  });
}

/** A box from which somebody sees all the points and throws them: a room full of windows on a foot of brick. */
function signalBox(): Site {
  const b = new Site();
  const [X, Z] = [18, 11];
  const [boards, trim, tiles] = [paint('#d9cba6', 'boards'), paint('#6d4f38'), paint('#5d6b73', 'pantiles')];
  const FLOOR = 24;
  b.facing(0).block(STONE, -23, 23, 0, 0.6, -15, 15, false).block(BRICK, -X, X, 0.6, FLOOR, -Z, Z).block(BRICK_DARK, -X - 0.5, X + 0.5, FLOOR, FLOOR + 1.4, -Z - 0.5, Z + 0.5, false);
  b.block(boards, -X, X, FLOOR + 1.4, FLOOR + 21, -Z, Z);
  around(b, X, Z, (half, side) => {
    // sashes all round, but for the door at the head of the stairs
    const count = side % 2 ? 2 : 4;
    const [u0, u1] = [1 - half, half - 1];
    b.rect(trim, u0 - 0.4, u1 + 0.4, FLOOR + 7.6, FLOOR + 18.6);
    const each = (u1 - u0) / count;
    for (let i = 0; i < count; i++) {
      const x = u0 + i * each;
      b.rect(P.glass, x + 0.4, x + each - 0.4, FLOOR + 8.2, FLOOR + 18, 0.3).rect(trim, x + each / 2 - 0.2, x + each / 2 + 0.2, FLOOR + 8.2, FLOOR + 18, 0.45).rect(trim, x, x + each, FLOOR + 14.4, FLOOR + 14.8, 0.45);
    }
    if (side === 0 || side === 2) {
      for (const u of [-10, 0, 10]) b.disc(BRICK_DARK, u, 14.4, 3, 0.1, 14).rect(BRICK_DARK, u - 3, u + 3, 7.6, 14.4, 0.1).disc(P.dim, u, 14.4, 2.3, 0.2, 14).rect(P.dim, u - 2.3, u + 2.3, 8.4, 14.4, 0.2).rect(P.white, u - 0.15, u + 0.15, 8.4, 16.6, 0.3).rect(P.white, u - 2.3, u + 2.3, 12.2, 12.5, 0.3);
    }
  });
  b.facing(0);
  hip(b, tiles, { width: 2 * X, depth: 2 * Z, eave: FLOOR + 21, rise: 9, over: 4 });
  b.rod(P.steel, [11, FLOOR + 26, 3], [11, FLOOR + 35, 3], 0.8, { sides: 7 }).rod(P.steel, [11, FLOOR + 35, 3], [11, FLOOR + 36, 3], 1.4, { to: 0.3, sides: 7 });
  b.facing(Math.PI, 0, 0, -Z);
  b.board(drawing('sign:box', 17, 3.2, (pen) => pen.ground('#f1ead6').frame(0.12, 16.88, 0.12, 3.08, 0.14, navy).text(here(`${NAME}信号扱所`, '火车站信号楼', `${ROMAN} SIGNAL BOX`), 8.5, 1.6, 1.9, navy, { type: 'plain', max: 15.8 })), trim, 0, FLOOR + 2.6, 0.1, 0.5);
  // the stairs climb along its right end
  b.facing(-Math.PI / 2, -X, 0, 0);
  const steps = 11;
  for (let i = 0; i < steps; i++) b.block(GIRDER, -9.6 + i * 1.5, -8 + i * 1.5, ((i + 1) * (FLOOR + 0.6)) / steps - 0.5, ((i + 1) * (FLOOR + 0.6)) / steps, 0.4, 4.4, false);
  b.block(GIRDER, 6.4, 10.8, FLOOR + 0.6, FLOOR + 1.4, 0.5, 4.6, false).rect(paint('#6b7f6d'), 6.9, 10.3, FLOOR + 1.4, FLOOR + 13.4, 0.5);
  b.prism(GIRDER, [[-10, 0.6], [-9, 0.6], [6.8, FLOOR + 0.6], [5.8, FLOOR + 0.6]], 4.2, 4.6, false).rod(GIRDER, [-9.4, 7.6, 4.4], [6.4, FLOOR + 7.4, 4.4], 0.25, { sides: 5 }).rod(GIRDER, [6.4, FLOOR + 7.4, 4.4], [10.8, FLOOR + 7.4, 4.4], 0.25, { sides: 5 });
  for (const [u, v] of [[-9.4, 0.6], [-1.6, 13], [6.4, FLOOR + 1], [10.7, FLOOR + 1]]) b.rod(GIRDER, [u, v, 4.4], [u, v + 6.8, 4.4], 0.25, { sides: 5 });
  b.rod(GIRDER, [10.4, 0.6, 4.2], [10.4, FLOOR + 0.6, 4.2], 0.5, { sides: 6 });
  return b;
}

/** Water for steam engines, in a tank of boards on a tower of brick. */
function waterTower(): Site {
  const b = new Site();
  const [wood, hoop] = [paint('#8f6d4c', 'ribs'), paint('#5c5751')];
  b.facing(0).rod(STONE, [0, 0, 0], [0, 1, 0], 12, { sides: 12, casts: true }).rod(BRICK, [0, 1, 0], [0, 32, 0], 9.6, { to: 8.8, sides: 12, casts: true }).rod(BRICK_DARK, [0, 32, 0], [0, 34, 0], 9, { to: 11.4, sides: 12, casts: true });
  b.rod(wood, [0, 34, 0], [0, 52, 0], 11.6, { sides: 16, casts: true });
  for (const v of [36, 42.6, 49.6]) b.rod(hoop, [0, v, 0], [0, v + 0.8, 0], 11.85, { sides: 16 });
  b.rod(paint('#5d6b73', 'ribs'), [0, 52, 0], [0, 60, 0], 13, { to: 0.6, sides: 16, casts: true }).ball(hoop, 0, 60.6, 0, 0.9);
  b.facing(Math.PI);
  b.at(0, 0, 9.4, () => {
    b.rect(P.brown, -3, 3, 1, 12.6, 0.1).rect(paint('#7a5a40'), -2.5, 2.5, 1, 12, 0.2).disc(BRICK_DARK, 0, 23.4, 2.6, 0, 12).disc(P.dim, 0, 23.4, 1.9, 0.12, 12);
  });
  // the pipe with its leather bag, over the track
  b.rod(hoop, [5, 33, 6], [5, 33, 12.6], 0.9, { sides: 7 }).rod(hoop, [5, 33.4, 12.2], [5, 24, 12.2], 0.8, { sides: 7 }).rod(paint('#4b4138'), [5, 24.4, 12.2], [5, 17, 12.2], 0.9, { to: 1.2, sides: 7 }).rod(hoop, [5, 32, 11], [5, 26, 9], 0.2, { sides: 4 });
  // the gauge on the tank: a board with a pointer
  b.at(-4, 36, 11.2, () => b.board(drawing('tank:gauge', 2.2, 13, (pen) => {
    pen.ground('#f1ead6').frame(0.08, 2.12, 0.08, 12.92, 0.12, '#38332e');
    for (let i = 1; i < 9; i++) pen.line([[0.3, i * 1.44], [i % 2 ? 0.9 : 1.4, i * 1.44]], 0.12, '#38332e');
    pen.poly([[2, 8.4], [1.1, 8.9], [2, 9.4]], red);
  }), hoop, 0, 0, 0, 0.3), -0.35);
  return b;
}

/** A shed for one engine, with smoke hoods along its ridge. The track runs in at the front and out at the back. */
function engineShed(): Site {
  const b = new Site();
  const [X, Z, IN, EAVE] = [25, 95, 18.4, 46.6];
  const [roof, trim] = [paint('#5b6468', 'ribs'), paint('#5f5147')];
  for (const s of [-1, 1]) {
    b.facing(0).block(BRICK, Math.min(s * IN, s * (X - 0.6)), Math.max(s * IN, s * (X - 0.6)), 0, EAVE, -Z, Z);
    b.facing((s * Math.PI) / 2, s * (X - 0.6), 0, 0);
    // buttresses, and between them tall windows with round heads
    for (let i = 0; i <= 8; i++) b.block(BRICK, -Z + i * 23.55 - (i ? 1.6 : 0) + (i === 8 ? -1.6 : 0), -Z + i * 23.55 + (i === 8 ? 0 : 1.6) + (i ? 0 : 1.6), 0, EAVE - 5, 0, 0.9, false);
    for (let i = 0; i < 8; i++) {
      const u = -Z + 11.8 + i * 23.55;
      b.rect(BRICK_DARK, u - 4.6, u + 4.6, 11, 29.4, 0.1).disc(BRICK_DARK, u, 29.4, 4.6, 0.1, 18).rect(P.dim, u - 3.8, u + 3.8, 12, 29.4, 0.22).disc(P.dim, u, 29.4, 3.8, 0.22, 18);
      for (const k of [-1.9, 0, 1.9]) b.rect(P.ivory, u + k - 0.15, u + k + 0.15, 12, k ? 32.6 : 33, 0.34);
      for (const v of [16.4, 20.8, 25.2, 29.4]) b.rect(P.ivory, u - 3.8, u + 3.8, v - 0.15, v + 0.15, 0.34);
      b.block(STONE, u - 5, u + 5, 10, 11, 0, 0.8, false);
    }
    b.block(STONE, -Z, Z, 0, 2.4, 0, 0.7, false);
  }
  // the ridge runs along the track
  b.facing(Math.PI / 2);
  gable(b, roof, { width: 2 * Z, depth: 2 * (X - 0.6), eave: EAVE, rise: 12, over: 1.6, thick: 1.2, verge: trim, ridge: trim });
  for (const z of [-60, 0, 60]) {
    b.at(z, 0, 0, () => {
      b.block(trim, -13, 13, EAVE + 11.4, EAVE + 14, -4, 4).block(paint('#746455', 'boards'), -13, 13, EAVE + 14, EAVE + 15.6, -3.4, 3.4, false);
      for (const u of [-12.4, -4.2, 4.2, 12.4]) for (const w of [-3, 3]) b.block(trim, u - 0.3, u + 0.3, EAVE + 15.6, EAVE + 16.3, w - 0.3, w + 0.3, false);
      for (const s of [-1, 1]) b.facet(roof, s > 0 ? [[-14, EAVE + 15.4, 6], [14, EAVE + 15.4, 6], [14, EAVE + 17.4, 0], [-14, EAVE + 17.4, 0]] : [[14, EAVE + 15.4, -6], [-14, EAVE + 15.4, -6], [-14, EAVE + 17.4, 0], [14, EAVE + 17.4, 0]]);
    });
  }
  for (const [turn, z] of [[Math.PI, -Z], [0, Z]]) {
    b.facing(turn, 0, 0, z);
    // boards close the gable over the doorway, and lie on the ends of the walls
    b.prism(paint('#8d7a62', 'ribs'), [[-X + 0.6, EAVE - 3], [X - 0.6, EAVE - 3], [X - 0.6, EAVE], [0, EAVE + 11.8], [-X + 0.6, EAVE]], -1.4, 0.1);
    b.rect(trim, -X + 0.6, X - 0.6, EAVE - 3, EAVE - 1.6, 0.2).disc(P.ivory, 0, EAVE + 4.4, 2.6, 0.2, 16).disc(P.dim, 0, EAVE + 4.4, 2, 0.3, 16);
    // the doors stand open against the walls
    for (const s of [-1, 1]) {
      b.block(paint('#6f7f6c', 'ribs'), Math.min(s * (IN + 0.4), s * (X - 0.2)), Math.max(s * (IN + 0.4), s * (X - 0.2)), 1.4, EAVE - 3.4, 0.2, 1.2, false);
      for (const v of [8, 24, 40]) b.rect(trim, Math.min(s * (IN + 0.4), s * (X - 0.2)), Math.max(s * (IN + 0.4), s * (X - 0.2)), v, v + 1, 1.3);
    }
    b.board(drawing('sign:shed', 14, 3, (pen) => pen.ground('#38332e').text(here(`${NAME}機関区`, '机务段', 'ENGINE SHED'), 7, 1.5, 1.9, cream, { type: 'plain', max: 13 })), trim, 0, EAVE - 2.7, 0.1, 0.4);
  }
  // the pit under the engine is dark, and the floor beside it black with coal
  b.facing(0).block(paint('#6f675b', 'ground'), -IN, -9.6, 0, 0.5, -Z, Z, false).block(paint('#6f675b', 'ground'), 9.6, IN, 0, 0.5, -Z, Z, false);
  return b;
}

/** Coal goes up a ramp on the far side, and down a chute into the tender. */
function coalStage(): Site {
  const b = new Site();
  const [timber, planks, coal] = [paint('#80654b'), paint('#97795a', 'boards'), paint('#3f3a37', 'stones')];
  b.facing(0).block(paint('#8a8071', 'ground'), -30, 30, 0, 0.5, -17, 17, false);
  // the bunker on its trestle
  for (const x of [-15, 0, 15]) {
    for (const z of [-9, 9]) b.block(timber, x - 1.1, x + 1.1, 0.5, 35, z - 1.1, z + 1.1);
    b.rod(timber, [x, 4, -9], [x, 26, 9], 0.7, { sides: 4 }).rod(timber, [x, 4, 9], [x, 26, -9], 0.7, { sides: 4 });
  }
  for (const z of [-9, 9]) {
    b.rod(timber, [-15, 5, z], [0, 24, z], 0.7, { sides: 4 }).rod(timber, [15, 5, z], [0, 24, z], 0.7, { sides: 4 }).block(timber, -18, 18, 26, 27.6, z - 0.9, z + 0.9, false);
  }
  b.block(planks, -18, 18, 34, 48, -11, 11);
  b.facing(Math.PI / 2).prism(planks, [[-11, 48], [-3.4, 27.6], [3.4, 27.6], [11, 48]], -17.6, 17.6);
  b.facing(0);
  for (let i = 0; i < 5; i++) b.ball(coal, -13 + i * 6.4, 47.6, i % 2 ? 2 : -2, 6, 3, 7, { rough: 0.12 });
  for (const x of [-18, -9, 0, 9, 18]) for (const z of [-11.2, 11.2]) b.block(timber, x - 0.7, x + 0.7, 30, 49, z - 0.4, z + 0.4, false);
  // a roof on posts over it
  for (const x of [-17, 17]) for (const z of [-9.6, 9.6]) b.block(timber, x - 0.7, x + 0.7, 48, 56.4, z - 0.7, z + 0.7, false);
  gable(b, paint('#6a6d68', 'ribs'), { width: 36, depth: 21, eave: 56, rise: 7.6, over: 2.4, verge: timber, wall: planks });
  // the chute hangs out over the track side
  b.facing(Math.PI, 0, 0, -11);
  b.prism(RUST, [[-3.6, 33], [3.6, 33], [3, 35], [-3, 35]], -1, 0.4);
  b.at(0, 34, 0, () => b.block(RUST, -3, 3, -11, 0, 0, 0.6).block(RUST, -3.4, -2.8, -11, 0, 0, 2.4, false).block(RUST, 2.8, 3.4, -11, 0, 0, 2.4, false), 0, 0.62);
  b.rod(P.iron, [-3, 44, 0], [-3, 27, 5.4], 0.18, { sides: 3 }).rod(P.iron, [3, 44, 0], [3, 27, 5.4], 0.18, { sides: 3 });
  // a hoist brings it up from the heap
  b.facing(0);
  b.ball(coal, 23, 0.4, 6, 7, 6, 9, { round: 11, casts: true, rough: 0.12 }).ball(coal, 23.4, 0.2, -6, 6, 4, 7, { round: 9, casts: true, rough: 0.14 });
  for (const z of [-2, 2]) b.rod(P.iron, [27.1, 0.5, z], [17.6, 49, z], 0.5, { sides: 5 });
  b.block(RUST, 21.2, 24.6, 18, 22, -2.6, 2.6, false);
  // steps for whoever trims it
  for (let i = 0; i < 12; i++) b.block(timber, -26.6 + i * 0.7, -25 + i * 0.7, i * 2.8 + 0.5, i * 2.8 + 1, -3, 3, false);
  b.rod(timber, [-27, 0.5, 3.2], [-18.4, 34, 3.2], 0.5, { sides: 4 }).rod(timber, [-27, 0.5, -3.2], [-18.4, 34, -3.2], 0.5, { sides: 4 }).rod(timber, [-27, 7, 3.2], [-18.4, 40.6, 3.2], 0.3, { sides: 4 });
  return b;
}

const sack = paint('#cbb488');

/** Goods wait here for a wagon: a hall with big doors, and a platform under its roof along the track. */
function goodsShed(): Site {
  const b = new Site();
  const [boards, roof, trim, stone] = [paint('#a98760', 'ribs'), paint('#6f7a7c', 'ribs'), paint('#6a5140'), paint('#bdb29c', 'bricks')];
  const [FLOOR, EAVE, FRONT, REAR] = [11.6, 32, -8, 21];
  b.facing(0).block(stone, -68, 68, 0, FLOOR - 1, -21.6, REAR).block(paint('#d1c7b1'), -68.4, 68.4, FLOOR - 1, FLOOR, -22, REAR + 0.2, false);
  b.block(boards, -64, 64, FLOOR, EAVE, FRONT, REAR - 0.6);
  // one long slope from the back over the hall to the track
  const [low, high, back] = [36.6, 45, 31];
  const side = (x: number): Spot[] => [[x, low, -21], [x, high, 9], [x, back, REAR + 0.4]];
  const [a, c] = [side(-68), side(68)];
  b.facet(roof, [a[0], a[1], c[1], c[0]]).facet(roof, [a[1], a[2], c[2], c[1]]);
  const down = (p: Spot): Spot => [p[0], p[1] - 1.1, p[2]];
  b.facet(trim, [down(c[0]), down(c[1]), down(a[1]), down(a[0])]).facet(trim, [down(c[1]), down(c[2]), down(a[2]), down(a[1])]);
  b.facet(trim, [down(c[0]), down(a[0]), a[0], c[0]]).facet(trim, [down(a[2]), down(c[2]), c[2], a[2]]);
  for (const p of [a, c]) {
    const edge = [down(p[0]), down(p[1]), p[1], p[0]];
    const far = [down(p[1]), down(p[2]), p[2], p[1]];
    b.facet(trim, p === a ? edge.reverse() : edge).facet(trim, p === a ? far.reverse() : far);
  }
  for (const s of [-1, 1]) {
    const gableEnd: Spot[] = [[s * 64, EAVE, FRONT], [s * 64, EAVE, REAR - 0.6], [s * 64, back, REAR - 0.6], [s * 64, high - 1, 9], [s * 64, 39.4, FRONT]];
    b.facet(boards, s > 0 ? gableEnd.slice().reverse() : gableEnd);
  }
  b.facing(Math.PI, 0, FLOOR, FRONT);
  b.rect(boards, -64, 64, EAVE - FLOOR, 27.4, 0);
  for (const u of [-46, 0, 46]) {
    b.block(paint('#7c8a72', 'boards'), u - 9, u + 9, 0, 17.4, 0.1, 0.9, false).rect(trim, u - 19, u + 10, 17.6, 18.5, 1);
    for (const x of [u - 8.4, u, u + 7.6]) b.rect(trim, x, x + 0.8, 0, 17.4, 1);
    b.rect(trim, u - 9, u + 9, 8, 8.8, 1);
  }
  b.rect(paint('#4b4239', 'bare'), 10, 18, 0, 17.4, 0.15);
  for (const u of [-66, -40, -14, 14, 40, 66]) {
    b.block(trim, u - 0.8, u + 0.8, 0, 24.8, 9.4, 11).rod(trim, [u, 18, 10.2], [Math.min(u + 5, 67), 23.8, 10.2], 0.5, { sides: 4 }).rod(trim, [u, 18, 10.2], [Math.max(u - 5, -67), 23.8, 10.2], 0.5, { sides: 4 });
  }
  b.board(drawing('sign:goods', 20, 3.6, (pen) => pen.ground('#f1ead6').frame(0.12, 19.88, 0.12, 3.48, 0.14, '#38332e').text(here(`${NAME}貨物取扱所`, '货运营业厅', 'GOODS OFFICE'), 10, 1.8, 2, '#38332e', { type: 'plain', max: 18.4 })), trim, -23, 19.4, 0, 0.8);
  // what waits: crates, sacks, barrels and a barrow
  for (const [u, w, s, v] of [[-60, 4, 5, 0], [-54.6, 4.4, 4.4, 0], [-58, 4, 4, 5], [28, 4, 5.4, 0], [33.6, 4.6, 4.4, 0]]) b.block(P.crate, u - s / 2, u + s / 2, v, v + s, w - s / 2, w + s / 2);
  for (const [u, v] of [[-31, 0], [-27, 0], [-23, 0], [-29, 2.6], [-25, 2.6], [-27, 5.2]]) b.ball(sack, u, v + 1.4, 4, 2.3, 1.5, 3, { round: 8, rows: 4 });
  for (const u of [57, 61.4]) b.rod(paint('#7b5a40', 'ribs'), [u, 0, 4], [u, 5.6, 4], 2, { sides: 10 }).rod(P.iron, [u, 1.4, 4], [u, 1.9, 4], 2.1, { sides: 10 }).rod(P.iron, [u, 3.8, 4], [u, 4.3, 4], 2.1, { sides: 10 });
  b.at(20, 0, 7.4, () => {
    b.block(P.timber, -4, 4, 1.8, 2.4, -2, 2, false).rod(P.iron, [4, 2.2, 0], [7.4, 6.8, 0], 0.3, { sides: 4 }).block(P.box, -3, 1, 2.4, 5.6, -1.6, 1.6, false);
    for (const x of [-2.6, 2.6]) b.rod(P.dark, [x, 1, -2.1], [x, 1, 2.1], 1, { sides: 8 });
  });
  // the road side, and the steps up to it
  b.facing(0, 0, 0, REAR - 0.6);
  for (const u of [-40, 0, 40]) b.rect(paint('#7c8a72', 'boards'), u - 8, u + 8, FLOOR, 27, 0.2).rect(trim, u - 8.6, u + 8.6, 27, 28, 0.3);
  for (const s of [-1, 1]) {
    b.facing((-s * Math.PI) / 2, -s * 64, FLOOR, 6);
    sash(b, 0, 7, 9, 7, { frame: trim, inside: 'one' });
  }
  return b;
}

const DANGER = () =>
  drawing('sign:danger', 5, 3.4, (pen) => pen.ground('#efc33c').frame(0.1, 4.9, 0.1, 3.3, 0.16, '#38332e').text(here('高圧危険', '高压危险', 'DANGER'), 2.5, 1.05, 1.05, '#38332e', { type: 'plain', max: 4.4 }).poly([[2.7, 3.1], [2, 2.2], [2.45, 2.2], [2.2, 1.6], [3, 2.45], [2.55, 2.45]], red));

/** Here the current is made fit for the wire over the track. */
function substation(): Site {
  const b = new Site();
  const [X, Z] = [42, 28];
  const [gravel, wire, tank] = [paint('#c2b8a2', 'stones'), paint('#a4aa9f', 'bare', 0.7), paint('#9aa39b')];
  b.facing(0).block(gravel, -X, X, 0, 0.5, -Z, Z, false);
  around(b, X - 0.6, Z - 0.6, (half, side) => {
    b.block(P.concrete, -half, half, 0.5, 1.8, -0.7, 0, false).rect(wire, -half, half, 9.4, 9.8, 0).rect(wire, -half, half, 5.4, 5.6, 0);
    bars(b, wire, -half, half, 1.8, 9.6, 0, Math.round(half / 1.7), 0.24);
    if (!side) b.drawn(DANGER(), 26, 4, 0.2).rect(P.steel, 8, 20, 1.8, 9.8, 0.1).rect(gravel, 8.6, 13.7, 2.4, 9.2, 0.15).rect(gravel, 14.3, 19.4, 2.4, 9.2, 0.15);
    if (side === 2) b.drawn(DANGER(), -20, 4, 0.2);
  });
  // the house with the switches in it
  b.facing(0).block(paint('#d8ceb4'), 12, 37, 0.5, 21, -2, 22);
  b.at(24.5, 0, 10, () => parapet(b, paint('#d8ceb4'), 25, 24, 21, 0, 1.6));
  b.facing(Math.PI, 24.5, 0, -2);
  b.rect(P.bronze, -3, 3, 0.6, 14, 0.15).rect(P.dim, -2.2, 2.2, 8, 13, 0.25);
  for (const u of [-8.6, 8.6]) b.rect(P.steel, u - 2.6, u + 2.6, 9, 14, 0.15).rect(P.dim, u - 2.2, u + 2.2, 9.4, 13.6, 0.25);
  b.drawn(drawing('sign:substation', 16, 2.4, (pen) => pen.ground('#d8ceb4').text(here(`${NAME}変電所`, '牵引变电所', 'SUBSTATION'), 8, 1.2, 1.7, '#3f4a46', { type: 'plain', max: 15 })), 0, 16.4, 0.1);
  b.facing(-Math.PI / 2, 12, 0, 10);
  airCon(b, 4, 2, 0.2);
  sash(b, -5, 8, 6, 5);
  // two transformers with their ribs and the insulators on top
  b.facing(0);
  for (const x of [-29, -9]) {
    b.at(x, 0.5, 8, () => {
      b.block(P.concrete, -7.4, 7.4, 0, 1.4, -5.4, 5.4, false).block(tank, -5, 5, 1.4, 12.6, -4, 4).rod(tank, [-5, 15, 0], [3, 15, 0], 1.7, { sides: 9, casts: true });
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.block(tank, -4.4 + i * 1.7, -3.8 + i * 1.7, 2.4, 11.4, s > 0 ? 4 : -6.4, s > 0 ? 6.4 : -4, false);
      for (const u of [-3, 0.6, 4.2]) insulator(b, u, 12.6, u > 4 ? 0 : 2.2, 6.4);
    });
  }
  // the portal of steel lattice that the wires come in by
  const [low, high] = [36, 40];
  for (const x of [-38, 2]) {
    lattice(b, x, -14, 0.5, 47, 1.8);
  }
  for (const v of [low, high]) for (const z of [-15.4, -12.6]) b.rod(GIRDER, [-38, v, z], [2, v, z], 0.35, { sides: 4 });
  for (let i = 0; i < 8; i++) for (const z of [-15.4, -12.6]) b.rod(GIRDER, [-38 + i * 5, i % 2 ? high : low, z], [-33 + i * 5, i % 2 ? low : high, z], 0.25, { sides: 3, open: true });
  for (const x of [-29, -18, -7]) {
    b.at(x, low, -14, () => {
      b.block(GIRDER, -0.4, 0.4, -0.35, 0.35, -1.6, 1.6, false).rod(P.dark, [0, 0, 0], [0, -6, 0], 0.25, { sides: 4 });
      for (let i = 0; i < 4; i++) b.rod(P.white, [0, -1.4 - i * 1.3, 0], [0, -2.2 - i * 1.3, 0], 1, { to: 0.5, sides: 7 });
    });
    b.rod(P.dark, [x, low - 6, -14], [x < -20 ? -32 : -12, 19.4, 10], 0.14, { sides: 3, open: true });
  }
  return b;
}

/** Discs of china one on the other. */
function insulator(b: Site, u: number, v: number, w: number, high: number): void {
  const discs = Math.round(high / 1.3);
  b.rod(P.brown, [u, v, w], [u, v + high + 0.8, w], 0.35, { sides: 5 });
  for (let i = 0; i < discs; i++) b.rod(paint('#8d5a43'), [u, v + 0.3 + i * 1.3, w], [u, v + 1 + i * 1.3, w], 1, { to: 0.5, sides: 7 });
}

/** A mast of four angles with diagonals between them, `half` wide to either side. */
export function lattice(b: Site, x: number, z: number, v0: number, v1: number, half: number, coat: Paint = GIRDER, to = half, bays = Math.round((v1 - v0) / (half * 2.6))): void {
  const at = (t: number, i: number): Spot => {
    const h = half + (to - half) * t;
    return [x + (i === 0 || i === 3 ? -h : h), v0 + (v1 - v0) * t, z + (i < 2 ? -h : h)];
  };
  const thick = Math.max(half * 0.13, 0.28);
  const truss = (): void => {
    for (let i = 0; i < 4; i++) {
      b.rod(coat, at(0, i), at(1, i), thick, { sides: 4, open: true, casts: half > 3 });
      for (let k = 0; k < bays; k++) {
        const [t0, t1] = [k / bays, (k + 1) / bays];
        b.rod(coat, at(t0, k % 2 ? i : (i + 1) % 4), at(t1, k % 2 ? (i + 1) % 4 : i), thick * 0.62, { sides: 3, open: true });
        b.rod(coat, at(t1, i), at(t1, (i + 1) % 4), thick * 0.62, { sides: 3, open: true });
      }
    }
  };
  // a narrow one looks like a solid post from further off
  if (half > 2) b.dear(3, truss);
  else b.afar(1.4, () => b.dear(1.5, truss), () => b.block(coat, x - half, x + half, v0, v1, z - half, z + half, false));
}

/** A crane that strides over a track and a road, and lifts containers from one to the other. */
function gantry(): Site {
  const b = new Site();
  const [coat, dark] = [paint('#d0923a'), paint('#5f5a52')];
  const BEAM = 62;
  for (const s of [-1, 1]) {
    // two legs, a sill between them, and the rail that they roll on
    b.facing((s * Math.PI) / 2, s * 68, 0, 0);
    b.block(paint('#a79d8a', 'stones'), -30, 30, 0, 0.8, -5, 5, false).block(P.iron, -30, 30, 0.8, 1.9, -0.6, 0.6, false);
    b.block(coat, -25, 25, 4.4, 9, -2.2, 2.2);
    for (const u of [-20, -14, 14, 20]) b.rod(dark, [u, 3.6, -1.3], [u, 3.6, 1.3], 1.9, { sides: 10 });
    for (const k of [-1, 1]) b.prism(coat, [[k * 20 - 2.4, 9], [k * 20 + 2.4, 9], [k * 12 + 2.2, BEAM], [k * 12 - 2.2, BEAM]], -2, 2);
    b.block(coat, -14, 14, BEAM - 12, BEAM - 9, -1.4, 1.4).rod(coat, [-17.4, 24, 0], [15, 46, 0], 0.7, { sides: 5 }).rod(coat, [17.4, 24, 0], [-15, 46, 0], 0.7, { sides: 5 });
  }
  b.facing(0);
  // a ladder on one of the legs
  for (const z of [17, 19.4]) b.rod(dark, [71, 9, z], [71, BEAM, z - 6], 0.25, { sides: 4 });
  for (let i = 0; i < 18; i++) b.rod(dark, [71, 11 + i * 2.8, 17 - i * 0.31], [71, 11 + i * 2.8, 19.4 - i * 0.31], 0.18, { sides: 3 });
  for (const z of [-12, 12]) b.block(coat, -74, 74, BEAM, BEAM + 8.6, z - 2, z + 2).block(dark, -74, 74, BEAM + 8.6, BEAM + 9.4, z - 0.6, z + 0.6, false);
  for (const x of [-73, 73]) b.block(coat, x - 1.6, x + 1.6, BEAM + 1, BEAM + 7, -10, 10);
  b.facing(Math.PI, 0, BEAM, -14);
  b.drawn(drawing('gantry:name', 34, 5, (pen) => pen.ground('#d0923a').text(here(`${NAME}貨物駅`, '火车站货场', 'FREIGHT YARD'), 12, 2.5, 3.4, '#3b2c1c', { type: 'plain', max: 21 }).text('30.5t', 28.6, 2.5, 3, '#3b2c1c', { type: 'latin' }), 10), 0, 1.8, 0.1);
  b.facing(0);
  // the trolley with the driver under it, and a box on its ropes
  const at = 22;
  b.block(paint('#c9c2b0'), at - 11, at + 11, BEAM + 10, BEAM + 17, -9, 9).block(dark, at - 12, at + 12, BEAM + 9, BEAM + 10, -13, 13).block(paint('#8d9a8e', 'ribs'), at - 11.6, at + 11.6, BEAM + 17, BEAM + 18.2, -9.6, 9.6, false);
  b.block(P.ivory, at + 13, at + 20, BEAM - 8, BEAM + 1, -5, 3).block(P.pane, at + 13.6, at + 19.4, BEAM - 6.6, BEAM - 1, -5.2, 3.2, false).block(dark, at + 12, at + 21, BEAM + 9, BEAM + 10, -5, 3, false);
  for (const x of [13.4, 19.6]) for (const z of [-4.6, 2.6]) b.block(dark, at + x - 0.4, at + x + 0.4, BEAM + 1, BEAM + 9, z - 0.4, z + 0.4, false);
  const lift = 24;
  for (const x of [-7, 7]) for (const z of [-5, 5]) b.rod(P.dark, [at + x, BEAM + 9, z], [at + x, lift + 20, z], 0.2, { sides: 3, open: true }).block(dark, at + x - 0.6, at + x + 0.6, lift + 17.4, lift + 18.6, z - 0.6, z + 0.6, false);
  b.block(paint('#c4483a'), at - 9, at + 9, lift + 18.6, lift + 20.4, -6, 6, false);
  b.block(paint('#7fa3bb', 'ribs'), at - 8, at + 8, lift, lift + 17.4, -12.4, 12.4);
  for (const z of [-12.5, 12.5]) b.block(P.steel, at - 7.9, at + 7.9, lift + 0.1, lift + 17.3, z - 0.12, z + 0.12, false);
  return b;
}

/** A hut for those who look after the track, and what they need for it. */
function trackHut(): Site {
  const b = new Site();
  const [boards, tin, trim] = [paint('#8f7458', 'boards'), paint('#8b8f88', 'ribs'), paint('#5f4a3a')];
  b.facing(0).block(paint('#b5a98f', 'stones'), -14, 14, 0, 0.5, -11, 11, false).block(boards, -10.4, 5, 0.5, 17, -3, 9.4);
  b.at(-2.7, 0, 3.2, () => gable(b, tin, { width: 15.4, depth: 12.4, eave: 17, rise: 5, over: 1.6, verge: trim, wall: boards }));
  b.facing(Math.PI, -2.7, 0, -3);
  b.rect(trim, -5.6, 0.2, 0.6, 14.6, 0.15).rect(paint('#6b7f6d', 'ribs'), -5, -0.4, 0.8, 14, 0.25);
  sash(b, 4, 6.4, 5, 5, { frame: trim, inside: 'one' });
  b.drawn(drawing('sign:hut', 5, 1.5, (pen) => pen.ground('#f1ead6').text(here('保線詰所', '养路工区', 'TRACK GANG'), 2.5, 0.75, 1, '#38332e', { type: 'plain', max: 4.6 })), 3.9, 13, 0.3);
  // shovels lean on the wall, sleepers and a rail lie ready, and a trolley stands on its end
  b.facing(0);
  for (const [x, lean] of [[6.6, 0], [8, 0.4]]) b.rod(P.timber, [x, 0.6, -2 + lean], [5.8, 11, 0.4 + lean], 0.22, { sides: 4 });
  for (let i = 0; i < 6; i++) b.block(paint('#6d543f'), 6.4 + (i % 2) * 0.2, 13 + (i % 2) * 0.2, 0.5 + Math.floor(i / 3) * 1.3, 1.8 + Math.floor(i / 3) * 1.3, 2 + (i % 3) * 2.3, 3.8 + (i % 3) * 2.3, false);
  for (const z of [-9.4, -8]) b.block(RUST, -12.6, 12.6, 0.5, 1.5, z - 0.3, z + 0.3, false);
  b.block(paint('#d9a02f'), 6.8, 12.4, 1.6, 2.4, -6.4, -1.6, false);
  for (const x of [7.8, 11.4]) for (const z of [-6.2, -1.8]) b.rod(P.dark, [x, 1.2, z - 0.3], [x, 1.2, z + 0.3], 0.9, { sides: 8 });
  b.rod(paint('#b7402f'), [-11.8, 0.5, 0], [-11.8, 6, 0], 1.6, { sides: 10 });
  bush(b, -11.6, 0.5, 9, 2);
  return b;
}

export const RAILWAY: Kinds = {
  pole: { '': mast },
  'line-sign': LINE_SIGNS,
  'signal-box': { '': signalBox },
  'water-tower': { '': waterTower },
  'engine-shed': { '': engineShed },
  'coal-stage': { '': coalStage },
  'goods-shed': { '': goodsShed },
  substation: { '': substation },
  containers: each(STACKS, containers),
  'containers-cn': each(LONG_STACKS, longContainers),
  gantry: { '': gantry },
  'track-hut': { '': trackHut },
};
