/**
 * Models seldom come alone: their pictures lie in a folder beside them, and as
 * a rule all of it is in one archive. Folders and archives can be brought
 * along as they are, and a layout goes out together with the models on it.
 */

type IsWanted = (name: string) => boolean;

/** Somebody may let go of a whole disk. No more than so many files are looked at, and no folder that lies deeper than this, nor an archive in so many others. */
const [MANY, DEEP, WRAPPED] = [4000, 8, 3];
/** So many bytes are unpacked at most. */
const LARGE = 400e6;

const isZip = ({ name }: File): boolean => /\.zip$/i.test(name);
/** Archives that nobody here can open. */
const isStrange = ({ name }: File): boolean => /\.(rar|7z)$/i.test(name);
/** What systems put into folders and archives for themselves. */
const isHidden = (path: string): boolean => /(^|[\\/])(\.|__MACOSX)/.test(path);

const later = <T>(ask: (done: (what: T) => void, failed: (why: unknown) => void) => void): Promise<T> => new Promise(ask);

/** The files that somebody has let go of over the window. Of those that lie in folders only the ones that are wanted. */
export async function filesIn(data: DataTransfer, isWanted: IsWanted): Promise<File[]> {
  // it is all gone once somebody waits for anything
  const files = [...data.files];
  const entries = [...data.items].flatMap((item) => item.webkitGetAsEntry() ?? []);
  if (!entries.some(({ isDirectory }) => isDirectory)) return files;

  const found: File[] = [];
  let seen = 0;
  const look = async (entry: FileSystemEntry, depth: number): Promise<void> => {
    if (++seen > MANY || isHidden(entry.name)) return;
    if (entry.isFile) {
      if (!depth || isWanted(entry.name)) found.push(await later<File>((done, failed) => (entry as FileSystemFileEntry).file(done, failed)));
      return;
    }
    if (depth === DEEP) return;
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // a hundred of them at a time
    for (let some: FileSystemEntry[]; (some = await later<FileSystemEntry[]>((done, failed) => reader.readEntries(done, failed))).length; ) {
      for (const one of some) await look(one, depth + 1);
    }
  };
  for (const entry of entries) await look(entry, 0).catch(() => undefined);
  return found;
}

/** The name at the end of a path in an archive. Many programs write UTF-8 there without saying so, and others what Chinese Windows has always had. */
function nameAt(path: string): string {
  let whole = path;
  const codes = Uint8Array.from(path, (one) => one.charCodeAt(0));
  if (/[\u0080-\u00ff]/.test(path) && !/[^\0-\u00ff]/.test(path)) {
    for (const coding of ['gbk', 'utf-8']) {
      try {
        whole = new TextDecoder(coding, { fatal: true }).decode(codes);
      } catch {
        // it was the other one, then
      }
    }
  }
  return whole.split(/[\\/]/).pop()!;
}

/** These files. In the place of an archive there is what is wanted of the files in it. Null if one of them cannot be opened. */
export async function unpacked(files: readonly File[], isWanted: IsWanted, wrapped = 0): Promise<File[] | null> {
  if (files.some(isStrange)) return null;
  if (!files.some(isZip) || wrapped === WRAPPED) return [...files];
  const { unzipSync } = await import('three/addons/libs/fflate.module.js');
  const all: File[] = [];
  for (const file of files) {
    if (!isZip(file)) {
      all.push(file);
      continue;
    }
    if (file.size > LARGE) return null;
    try {
      let left = LARGE;
      const found = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: ({ name, originalSize }) => !isHidden(name) && isWanted(name) && (left -= originalSize) >= 0,
      });
      for (const [path, bytes] of Object.entries(found)) all.push(new File([bytes as Uint8Array<ArrayBuffer>], nameAt(path)));
    } catch {
      return null;
    }
  }
  return unpacked(all, isWanted, wrapped + 1);
}

/** One file with all of these in it, by their names. */
export async function packed(files: Readonly<Record<string, Uint8Array>>): Promise<Uint8Array<ArrayBuffer>> {
  const { zipSync } = await import('three/addons/libs/fflate.module.js');
  return zipSync(files) as Uint8Array<ArrayBuffer>;
}
