import { create } from 'zustand';
import { jot, recall } from '../app/memo';
import { clamp } from '../core/math';
import { SECTIONS, type Section } from './mixer';

/** How loud the viewer wants it, which is kept for the next time. */

export type Volume = 'all' | Section;

interface Settings extends Record<Volume, number> {
  on: boolean;
  toggle(): void;
  /** Turn one of the volumes, from 0 to 1. Whoever turns one up wants to hear something. */
  setVolume(which: Volume, value: number): void;
}

const KEY = 'train-sandbox:sound';
const VOLUMES: readonly Volume[] = ['all', ...SECTIONS];
const USUAL: Pick<Settings, 'on' | Volume> = { on: true, all: 0.7, trains: 0.8, world: 0.6, desk: 0.6 };

/** What has been kept, as far as it makes sense. */
function restore(): typeof USUAL {
  const settings = { ...USUAL };
  try {
    const kept = JSON.parse(recall(KEY) ?? '{}') as Partial<Record<string, unknown>> | null;
    if (typeof kept?.on === 'boolean') settings.on = kept.on;
    for (const which of VOLUMES) {
      const value = kept?.[which];
      if (typeof value === 'number' && value >= 0 && value <= 1) settings[which] = value;
    }
  } catch {
    // nothing that can be read
  }
  return settings;
}

export const useSettings = create<Settings>()((set) => ({
  ...restore(),
  toggle: () => set((s) => ({ on: !s.on })),
  setVolume: (which, value) => set((s) => ({ [which]: clamp(value, 0, 1), on: s.on || value > s[which] })),
}));

useSettings.subscribe(({ on, all, trains, world, desk }) => jot(KEY, JSON.stringify({ on, all, trains, world, desk })));
