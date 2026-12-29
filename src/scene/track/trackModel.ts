import * as THREE from 'three';
import { type PieceDef, getDef } from '../../core/pieces';
import { Assembly, Later, type Model, joined, orderOf } from '../drawing/build';
import { TRACK } from '../drawing/look';
import { bed } from './beds';
import { rails } from './rails';
import { carry } from './structures';
import { box, sweep } from './sweep';

/** A solid with nothing on it but where it is and which way it faces, so that it can be joined with others like it. */
function solidOnly(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.attributes.position);
  out.setAttribute('normal', g.attributes.normal);
  out.setIndex(orderOf(g));
  return out;
}

/** A line of paint along the middle of every way through a set of points. */
function stripes({ states, form, paths }: PieceDef): THREE.BufferGeometry[] {
  if (!states) return [];
  const paint = box(1.3, TRACK.sleeperTop + 0.05, TRACK.sleeperTop + 0.35);
  // where two ways part, it ends before it comes to the next piece
  const crossed = form === 'slip' || form === 'scissors';
  return paths.map((path) => sweep(path, paint, 8, crossed ? path.len - 8 : path.len * 0.84));
}

/** The model of a kind of piece, in the piece's own frame. Each part of it is made when it is first wanted. */
class TrackModel {
  /** Everything there is of the piece. */
  readonly model: Model = new Later(() => this.built.model);
  private own?: { model: Model; shape: THREE.BufferGeometry };
  private bare?: THREE.BufferGeometry;
  private lines?: THREE.BufferGeometry[];

  constructor(private readonly def: PieceDef) {}

  private get built() {
    if (!this.own) {
      const kit = new Assembly();
      const outline = [...bed(kit, this.def), ...rails(kit, this.def), ...carry(kit, this.def)];
      this.own = { model: kit.model(), shape: joined(outline.map(solidOnly)) };
    }
    return this.own;
  }

  /** Its bed, its rails and the outside of what carries it, without their paint, for a piece that is held or picked out. */
  get shape(): THREE.BufferGeometry {
    return this.built.shape;
  }

  /** The same without the hill that is over some pieces: all that there is to be seen of them inside a mountain. */
  get line(): THREE.BufferGeometry {
    if (this.def.frame !== 'tunnel') return this.shape;
    const kit = new Assembly();
    return (this.bare ??= joined([...bed(kit, this.def), ...rails(kit, this.def)].map(solidOnly)));
  }

  /** A piece with points in it: a stripe between the rails along each of its paths, to show which way the points lie. */
  get ways(): THREE.BufferGeometry[] {
    return (this.lines ??= stripes(this.def));
  }
}

const cache = new Map<string, TrackModel>();

/** What a kind of piece looks like. Every copy of it on the table shares this. */
export function trackModel(defId: string): TrackModel {
  let model = cache.get(defId);
  if (!model) {
    model = new TrackModel(getDef(defId));
    cache.set(defId, model);
  }
  return model;
}
