/**
 * What the application does for the page that a page cannot do by itself. `bridge.cjs` hands it over.
 * In a browser there is no such thing.
 */

/** It keeps the layouts in a folder, each of them as a file. */
export interface LayoutFolder {
  read(): Promise<Folder>;
  /**
   * Write a layout down under this name, or with a number after it if another one goes by that name.
   * It takes the place of its file from before, if there is an `old` one. Returns the name that it
   * has got, or null if it could not be written.
   */
  write(name: string, text: string, old?: string): string | null;
  /** Returns whether it is gone. */
  remove(name: string): boolean;
  /** Have another folder chosen, and take all of them there. Null if nobody has chosen any. */
  move(): Promise<Moved | null>;
  /** Open the folder in the window that the system has for that. */
  show(): void;
}

/** It is `shut` if it cannot be opened: the disk is not there, or somebody has put it elsewhere. */
export interface Folder {
  path: string;
  shut: boolean;
  files: LayoutOnDisk[];
}

/** The text is null if the file cannot be read. */
export interface LayoutOnDisk {
  name: string;
  text: string | null;
}

/** Where the layouts are now and how many have been taken there, or why they are still where they were. */
export type Moved = { path: string; count: number } | { trouble: string };

/** It keeps the models that players have brought along, each of them in a file, in a folder of their own. */
export interface ModelFolder {
  /** What there was in the folder when the page began, without the shapes: the table may have some of them on it, so it has to know them from the start. */
  all: readonly ModelOnDisk[];
  /** Null if the file cannot be read. */
  read(file: string): Promise<Uint8Array<ArrayBuffer> | null>;
  /** Write one down, as a layout is written down. */
  write(name: string, bytes: Uint8Array<ArrayBuffer>, old?: string): Promise<string | null>;
  remove(file: string): Promise<boolean>;
  show(): void;
}

/** Its words as JSON, see src/core/own/bytes.ts. */
export interface ModelOnDisk {
  file: string;
  words: string;
}

/** It says how much memory it takes up, for the monitor (see src/ui/monitor). */
export interface MemoryUse {
  /** Bytes that the scripts of the page have in use. */
  scripts(): number;
  processes(): Promise<ProcessUse[]>;
}

export interface ProcessUse {
  /** What it is there for, as Electron has it: `Browser` is the application itself, `Tab` the page. */
  type: string;
  bytes: number;
}

/** The languages that the computer speaks, the best known first. The page tells which one it has taken, and the menus say the same. */
export interface Languages {
  system: readonly string[];
  speak(language: string): void;
}

declare global {
  var layoutFolder: LayoutFolder | undefined;
  var modelFolder: ModelFolder | undefined;
  var languages: Languages | undefined;
  var memoryUse: MemoryUse | undefined;
}
