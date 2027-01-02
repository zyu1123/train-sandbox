import { isLoose } from '../app/fleet';
import { type State, isAboard } from '../app/store/state';
import type { Air } from '../core/air';
import { crossingsOf } from '../core/crossings';
import { getDef, isSteel } from '../core/pieces';
import { trainType } from '../data/trains';
import { soundsOn } from './ambience';
import { LOOPS, type LoopName, type SoundName } from './recipes';
import { DESK_SOUNDS } from './recipes/desk';
import { TABLE_SOUNDS } from './recipes/table';
import { takeOf, takesOf } from './sounds';
import { soundsOf } from './voices/train';

/** What a hand does on the table or on the desk is heard at once, and nobody knows what it will be. All of these are short. But some of them belong to building, and are not heard as long as trains run. */
const BUILDING: readonly SoundName[] = ['lay', 'layBig', 'laySteel', 'unlay', 'stand', 'plant', 'spread', 'lift', 'earth', 'sweep', 'turn', 'found'];
const HANDS = [...Object.keys(DESK_SOUNDS), ...Object.keys(TABLE_SOUNDS)] as SoundName[];

const isLoop = (name: LoopName | SoundName): name is LoopName => name in LOOPS;
const keysOf = (name: LoopName | SoundName): string[] => (isLoop(name) ? [name] : Array.from({ length: takesOf(name) }, (_, take) => takeOf(name, take)));

/** The keys of all the sounds that a table may need in this air, in the order in which it is likely to: its trains, the hand that sets them off, and what stands around. */
export function needsOf({ trains, layout, seat, mode }: Pick<State, 'trains' | 'layout' | 'seat' | 'mode'>, air: Air): string[] {
  const types = new Set(trains.filter(({ id }) => !isLoose(id)).flatMap(({ spec }) => [spec.type, ...(spec.behind ? [spec.behind.type] : [])]));
  const names: (LoopName | SoundName)[] = [
    ...[...types].flatMap((type) => soundsOf(trainType(type))),
    ...(isAboard(seat) ? (['below'] as const) : []),
    ...HANDS.filter((name) => mode === 'build' || !BUILDING.includes(name)),
    ...(trains.length && layout.pieces.some(({ def }) => isSteel(getDef(def))) ? (['girder'] as const) : []),
    ...(crossingsOf(layout).length ? (['bell'] as const) : []),
    ...soundsOn(layout, air),
  ];
  return [...new Set(names)].flatMap(keysOf);
}
