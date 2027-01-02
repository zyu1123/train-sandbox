import * as THREE from 'three';
import type { Axis } from '../../core/own/upright';
import { listed, t } from '../../lang';

/** Reads the files that models come in. What it takes for that is only loaded when somebody brings one along. */

/** Why nothing can be made of a file, in words for whoever has brought it. */
export class Unreadable extends Error {}

/** What a file has in it, and which of its axes points up in files of this kind: always, or only as a rule. */
export interface Found {
  model: THREE.Object3D;
  up: Axis;
  isSure: boolean;
}

type Reader = (file: File, manager: THREE.LoadingManager, beside: Beside) => Promise<Found>;

/** The other files that have been chosen with it, by their names: the pictures, and what else it is made of. */
class Beside {
  private readonly addresses = new Map<string, string>();
  constructor(private readonly files: readonly File[]) {}

  /** Files know each other by paths that only make sense where they come from. All that is left of those is the name. */
  private static plain(path: string): string {
    const name = path.split(/[\\/]/).pop()!.split(/[?#]/)[0];
    try {
      return decodeURIComponent(name).normalize().toLowerCase();
    } catch {
      return name.normalize().toLowerCase();
    }
  }

  find(path: string): File | undefined {
    const name = Beside.plain(path);
    return this.files.find((file) => Beside.plain(file.name) === name);
  }

  first(ending: string): File | undefined {
    return this.files.find(({ name }) => endingOf(name) === ending);
  }

  /** Where the page finds what a file asks for by this path. Nothing is ever asked for anywhere else than among these files. */
  address(path: string): string {
    if (/^(blob|data):/.test(path)) return path;
    const name = Beside.plain(path);
    let address = this.addresses.get(name);
    if (!address) {
      const file = this.find(path);
      this.addresses.set(name, (address = file ? URL.createObjectURL(file) : 'data:,'));
    }
    return address;
  }

  clear(): void {
    for (const address of this.addresses.values()) URL.revokeObjectURL(address);
  }
}

const endingOf = (name: string): string => name.split('.').pop()!.toLowerCase();

const solid = (geometry: THREE.BufferGeometry): THREE.Object3D =>
  new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: !!geometry.attributes.color }));

const READERS: Readonly<Record<string, Reader>> = {
  glb: async (file, manager) => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { scene } = await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(), '');
    return { model: scene, up: 1, isSure: true };
  },
  gltf: async (file, manager) => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { scene } = await new GLTFLoader(manager).parseAsync(await file.text(), '');
    return { model: scene, up: 1, isSure: true };
  },
  fbx: async (file, manager) => {
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    return { model: new FBXLoader(manager).parse(await file.arrayBuffer(), ''), up: 1, isSure: true };
  },
  obj: async (file, manager, beside) => {
    const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
    const text = await file.text();
    const loader = new OBJLoader(manager);
    const paints = beside.find(/^\s*mtllib\s+(.+?)\s*$/m.exec(text)?.[1] ?? '') ?? beside.first('mtl');
    if (paints) {
      const { MTLLoader } = await import('three/addons/loaders/MTLLoader.js');
      loader.setMaterials(new MTLLoader(manager).parse(await paints.text(), ''));
    }
    return { model: loader.parse(text), up: 1, isSure: false };
  },
  stl: async (file) => {
    const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
    return { model: solid(new STLLoader().parse(await file.arrayBuffer())), up: 2, isSure: false };
  },
  ply: async (file) => {
    const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
    return { model: solid(new PLYLoader().parse(await file.arrayBuffer())), up: 2, isSure: false };
  },
  dae: async (file, manager) => {
    const { ColladaLoader } = await import('three/addons/loaders/ColladaLoader.js');
    const found = new ColladaLoader(manager).parse(await file.text(), '');
    if (!found) throw new Unreadable(t('这个 DAE 文件是空的'));
    return { model: found.scene, up: 1, isSure: true };
  },
};

/** The endings of the files that a model can come in, the ones that say the most about it first. */
export const ENDINGS = Object.keys(READERS);

/** Those, and what else a model may be made of. */
export const PARTS = [...ENDINGS, 'mtl', 'bin', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'];

/** Nobody means to put more than this on a table. */
const TOO_LARGE = 400e6;

/** What went wrong, for those cases in which somebody can do something about it. */
const TROUBLE: readonly (readonly [RegExp, string])[] = [
  [/draco/i, t('这个 GLB 用 Draco 压缩过，这里读不了。导出时把压缩关掉再试')],
  [/meshopt/i, t('这个 GLB 用 meshopt 压缩过，这里读不了。导出时把压缩关掉再试')],
  [/KTX2|basis/i, t('这个 GLB 的贴图是 KTX2 格式，这里读不了。换成 PNG 或 JPG 贴图再导出')],
  [/FBX version/i, t('这个 FBX 的版本太旧，用 2011 以后的格式再导出一次')],
];

/** The model that is in these files: one of them, and what belongs to it. */
export async function read(files: readonly File[]): Promise<Found> {
  const file = ENDINGS.flatMap((ending) => files.filter(({ name }) => endingOf(name) === ending))[0];
  if (!file) throw new Unreadable(t('这里面没有能读的模型。能读的格式：{list}', { list: listed(ENDINGS.map((ending) => ending.toUpperCase())) }));
  if (file.size > TOO_LARGE) throw new Unreadable(t('这个文件太大了，先在建模软件里减一减面数'));

  const beside = new Beside(files);
  const manager = new THREE.LoadingManager();
  let waiting = 0;
  let settled = (): void => undefined;
  const { itemStart, itemEnd } = manager;
  manager.itemStart = (address) => {
    waiting++;
    itemStart.call(manager, address);
  };
  manager.itemEnd = (address) => {
    itemEnd.call(manager, address);
    if (!--waiting) settled();
  };
  manager.setURLModifier((path) => beside.address(path));
  try {
    const found = await READERS[endingOf(file.name)](file, manager, beside);
    // pictures come in after the file that asks for them has been read. One that is not there does not keep the others from coming
    if (waiting) await new Promise<void>((done) => (settled = done));
    return found;
  } catch (error) {
    if (error instanceof Unreadable) throw error;
    const words = String(error instanceof Error ? error.message : error);
    throw new Unreadable(TROUBLE.find(([sign]) => sign.test(words))?.[1] ?? t('这个文件读不出来：可能坏了，或者格式和扩展名对不上'));
  } finally {
    beside.clear();
  }
}
