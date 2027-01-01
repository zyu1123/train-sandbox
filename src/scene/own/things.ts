import { broughtBy, fetchModel, modelNow } from '../../app/own/known';
import { editionOf } from '../../core/own/model';
import { getSceneryDef } from '../../core/scenery';
import { Assembly, type Model, box, once } from '../drawing/build';
import { paint } from '../drawing/ink';
import { Later } from '../drawing/later';
import { workshop } from '../drawing/workshop';
import type { Look } from '../scenery/looks';
import { modelOf, sheetOf } from './solid';

/** What the things look like that players have brought along to stand on the table. */

const [EARTH, STAKE, CORD] = [paint('#b7a684', 'ground'), paint('#a4855a'), paint('#d3c19b')];

/** A layout may have something on it that nobody has here. Its plot has been staked out, so that everybody sees where it belongs. */
function plot([w, d]: readonly [w: number, d: number]): Model {
  const [x, z] = [w / 2 - 1, d / 2 - 1];
  const kit = new Assembly().add(EARTH, box(w, 0.3, d, 0, 0.15, 0));
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) kit.add(STAKE, box(0.9, 6, 0.9, end * x, 3, side * z));
    kit.add(CORD, box(2 * x, 0.35, 0.35, 0, 5, side * z), box(0.35, 0.35, 2 * z, side * x, 4.4, 0));
  }
  return kit.model();
}

/** Has the file been read that it is in? If not, that is being done now. */
export function isRead(kind: string): boolean {
  if (modelNow(kind) !== undefined) return true;
  void fetchModel(kind).then(workshop.ring);
  return false;
}

/** Make it. All of it has to have been read. */
export function ownThing(kind: string): Model {
  const part = modelNow(kind)?.parts.thing;
  if (!part) {
    const { footprint } = getSceneryDef(kind);
    return plot(footprint.shape === 'rect' ? [footprint.w, footprint.d] : [2 * footprint.r, 2 * footprint.r]);
  }
  // what is kept to be shown from near by is the picture as it was packed, and that is all
  const whole = part.sheet && { ...part.sheet, small: new Uint8Array(0) };
  const sheet = part.sheet && sheetOf(part.sheet, () => whole);
  if (sheet) sheet.material.uniforms.uOpen.value = 1;
  return modelOf(part.body, sheet, false);
}

/** What tells how it is now from how it was before somebody changed it. */
export const editionNow = (kind: string): string => editionOf(broughtBy(kind)?.words ?? modelNow(kind) ?? { time: 0 });

const looks = new Map<string, { edition: string; look: Look }>();

/** What it looks like. That is the same object for as long as nobody changes it. */
export function ownLook(kind: string): Look {
  const edition = editionNow(kind);
  const known = looks.get(kind);
  if (known?.edition === edition) return known.look;
  const instead = (): Model => once('own plot', () => plot([30, 30]));
  const look = { model: new Later(() => ownThing(kind), () => (isRead(kind) ? null : instead())), flat: getSceneryDef(kind).height < 1.5 };
  looks.set(kind, { edition, look });
  return look;
}
