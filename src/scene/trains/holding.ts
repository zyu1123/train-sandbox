import * as THREE from 'three';

/**
 * Whether the parts of a model hold together. Two solids do if they run into
 * each other or come so near that nobody could see between them. What hangs in
 * the air is found by going from one part to the next. This is for tests: it
 * takes seconds.
 */

/** Millimetres between two parts that still count as touching. */
const NEAR = 0.045;

interface Lump {
  box: THREE.Box3;
  faces: THREE.Triangle[];
}

function lumpOf({ attributes: { position }, index }: THREE.BufferGeometry): Lump {
  const box = new THREE.Box3();
  const faces: THREE.Triangle[] = [];
  const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i) : i);
  const count = index?.count ?? position.count;
  for (let i = 0; i < count; i += 3) {
    const face = new THREE.Triangle(corner(i), corner(i + 1), corner(i + 2));
    if (face.getArea() < 1e-9) continue;
    faces.push(face);
    for (const at of [face.a, face.b, face.c]) box.expandByPoint(at);
  }
  return { box: box.expandByScalar(NEAR), faces };
}

const [ray, hit, span] = [new THREE.Ray(), new THREE.Vector3(), new THREE.Vector3()];
const own = new THREE.Box3();

/** The faces of one that come near the other at all. */
const near = ({ faces }: Lump, box: THREE.Box3): THREE.Triangle[] => faces.filter(({ a, b, c }) => own.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).intersectsBox(box));

/** An edge or a corner of the first goes through or up to a face of the second. */
function meets(some: THREE.Triangle[], others: THREE.Triangle[]): boolean {
  for (const { a, b, c } of some) for (const [from, to] of [[a, b], [b, c], [c, a]]) {
    const long = span.subVectors(to, from).length();
    if (!long) continue;
    ray.origin.copy(from);
    ray.direction.copy(span).divideScalar(long);
    for (const face of others) {
      if (ray.intersectTriangle(face.a, face.b, face.c, false, hit) && hit.distanceTo(from) <= long + NEAR) return true;
      if (face.closestPointToPoint(from, hit).distanceTo(from) < NEAR) return true;
    }
  }
  return false;
}

/** One is quite inside the other, where nobody sees it. */
function isWithin({ faces: [{ a }] }: Lump, { box, faces }: Lump): boolean {
  if (!box.containsPoint(a)) return false;
  ray.origin.copy(a);
  ray.direction.set(0.123, 0.931, 0.344).normalize();
  return faces.filter(({ a: p, b: q, c: r }) => ray.intersectTriangle(p, q, r, false, hit)).length % 2 === 1;
}

function touch(one: Lump, other: Lump): boolean {
  if (!one.box.intersectsBox(other.box)) return false;
  const [some, others] = [near(one, other.box), near(other, one.box)];
  return meets(some, others) || meets(others, some) || isWithin(one, other) || isWithin(other, one);
}

/** All the parts that nothing connects with the largest of them: the numbers of those that hang together in each case, and the middle of the first. */
export function floating(solids: readonly THREE.BufferGeometry[]): { parts: number[]; at: string }[] {
  const lumps = solids.map(lumpOf);
  const order = lumps.map((_, i) => i).filter((i) => lumps[i].faces.length).sort((a, b) => lumps[a].box.min.x - lumps[b].box.min.x);
  const leads = lumps.map((_, i) => i);
  const lead = (i: number): number => (leads[i] === i ? i : (leads[i] = lead(leads[i])));
  let open: number[] = [];
  for (const i of order) {
    const { box: { min } } = lumps[i];
    open = open.filter((k) => lumps[k].box.max.x >= min.x);
    for (const k of open) if (lead(i) !== lead(k) && touch(lumps[i], lumps[k])) leads[lead(i)] = lead(k);
    open.push(i);
  }
  const groups = new Map<number, number[]>();
  for (const i of order) groups.set(lead(i), [...(groups.get(lead(i)) ?? []), i]);
  const [, ...loose] = [...groups.values()].sort((a, b) => b.length - a.length);
  return loose.map((parts) => {
    const { box } = lumps[parts[0]];
    const say = (v: THREE.Vector3): string => v.toArray().map((n) => n.toFixed(2)).join(' ');
    return { parts, at: `${say(box.getCenter(new THREE.Vector3()))} size ${say(box.getSize(new THREE.Vector3()))}` };
  });
}
