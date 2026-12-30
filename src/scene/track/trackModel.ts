import * as THREE from 'three';
import { type PieceDef, getDef } from '../../core/pieces';
import { Assembly, type Model } from '../drawing/build';
import { joined, orderOf } from '../drawing/joined';
import { Later } from '../drawing/later';
import { bed } from './beds';
import { rails } from './rails';
import { shed } from './shed';
import { carry } from './structures';
import { ringAndPit } from './turntable';

/** All of these as one that has nothing on it but where it is: that is enough for a wash over it. */
const outlineOf = (solids: readonly THREE.BufferGeometry[]): THREE.BufferGeometry =>
  joined(solids.map((solid) => new THREE.BufferGeometry().setAttribute('position', solid.attributes.position).setIndex(orderOf(solid))));

/** The model of a kind of piece, in the piece's own frame. Each part of it is made when it is first wanted. */
class TrackModel {
  /** Everything there is of the piece. */
  readonly model: Model = new Later(() => {
    const kit = new Assembly();
    this.build(kit);
    return kit.model();
  });
  private outline?: THREE.BufferGeometry;
  private bare?: THREE.BufferGeometry;

  constructor(private readonly def: PieceDef) {}

  /** Put it together, and return its bed, its rails and the outside of what carries it. */
  private build(kit: Assembly): THREE.BufferGeometry[] {
    const { def } = this;
    return def.places ? ringAndPit(kit, def) : [...bed(kit, def), ...rails(kit, def), ...(def.shed ? shed(kit, def, def.shed) : carry(kit, def))];
  }

  /** Only that, without any paint, for a piece that is held or picked out. */
  get shape(): THREE.BufferGeometry {
    return (this.outline ??= outlineOf(this.build(new Assembly())));
  }

  /** The same without the hill that is over some pieces: all that there is to be seen of them inside a mountain. */
  get line(): THREE.BufferGeometry {
    if (this.def.frame !== 'tunnel') return this.shape;
    const kit = new Assembly();
    return (this.bare ??= outlineOf([...bed(kit, this.def), ...rails(kit, this.def)]));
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
