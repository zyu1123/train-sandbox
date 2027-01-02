import * as THREE from 'three';
import { DAY, type Look } from '../../core/air';

const three = ([x, y, z]: Look['dim']): { value: THREE.Vector3 } => ({ value: new THREE.Vector3(x, y, z) });

/** What the season, the hour and the weather do to a picture: see core/air.ts. All that is drawn asks here. On a fine day in summer it is as if there were nothing of it. */
export const AIR = {
  uNight: { value: DAY.night },
  uAwake: { value: DAY.awake },
  uDim: three(DAY.dim),
  uVeil: three(DAY.veil),
  uShade: three(DAY.shade),
  uSun: { value: DAY.sun },
  /** How much of that is there while the light goes over from one side to the other. */
  uTurned: { value: 1 },
  uLow: three(DAY.low),
  uHigh: three(DAY.high),
  uOwn: { value: DAY.own },
  /** Its colour, and how soon everything vanishes in it. */
  uFog: { value: new THREE.Vector4(...DAY.fog, DAY.dense) },
  uLying: { value: DAY.lying },
  uThick: { value: DAY.thick },
  /** Spring, autumn, winter, and snow. */
  uSeason: { value: new THREE.Vector4(DAY.spring, DAY.autumn, DAY.winter, DAY.snow) },
  uWet: { value: DAY.wet },
};

let worn = DAY;

/** Have everything look like this from now on. */
export function wear(look: Look): void {
  worn = look;
  AIR.uNight.value = look.night;
  AIR.uAwake.value = look.awake;
  AIR.uDim.value.set(...look.dim);
  AIR.uVeil.value.set(...look.veil);
  AIR.uShade.value.set(...look.shade);
  AIR.uSun.value = look.sun;
  AIR.uLow.value.set(...look.low);
  AIR.uHigh.value.set(...look.high);
  AIR.uOwn.value = look.own;
  AIR.uFog.value.set(...look.fog, look.dense);
  AIR.uLying.value = look.lying;
  AIR.uThick.value = look.thick;
  AIR.uSeason.value.set(look.spring, look.autumn, look.winter, look.snow);
  AIR.uWet.value = look.wet;
}

/** Draw something as it is on a fine day in summer, whatever it is like on the table. */
export function byDay<T>(draw: () => T): T {
  const before = worn;
  wear(DAY);
  const drawn = draw();
  wear(before);
  return drawn;
}
