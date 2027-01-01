import { create } from 'zustand';
import { LIGHT, type Look } from '../core/air';

/** Where the light on the table comes from just now, as seen from the middle of it. */
export const useDaylight = create<{ from: Look['dim'] }>()(() => ({ from: LIGHT.day }));
