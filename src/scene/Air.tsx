import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { useAir } from '../app/air';
import { LIGHT, type Look, between, lookOf } from '../core/air';
import { AIR, wear } from './drawing/air';
import { useDaylight } from './daylight';

/** Seconds that it takes for one hour to turn into another, or for the weather to change. Where the day goes by by itself, so many go into it, and it lasts so long at each hour. */
const [TURN, SLOWLY, LASTS] = [1.6, 14, 26];
export const turnsIn = (): number => (useAir.getState().flows ? SLOWLY : TURN);

/** Sees to it that everything looks as the season, the hour and the weather have it, and that one of them turns into the next little by little. */
export function AirMover() {
  const invalidate = useThree((s) => s.invalidate);
  const { season, hour, weather, flows } = useAir();
  /** How things look now, and on the way from where to where they are, if they are. */
  const now = useRef<Look | null>(null);
  const way = useRef<{ from: Look; to: Look; gone: number; takes: number; light: Look['dim']; turns: boolean } | null>(null);

  useEffect(() => {
    const to = lookOf({ season, hour, weather });
    if (!now.current) {
      now.current = to;
      wear(to);
      useDaylight.setState({ from: LIGHT[hour] });
    } else way.current = { from: now.current, to, gone: 0, takes: flows ? SLOWLY : TURN, light: LIGHT[hour], turns: LIGHT[hour].join() !== useDaylight.getState().from.join() };
    invalidate();
  }, [season, hour, weather, invalidate]);

  useEffect(() => {
    if (!flows) return;
    const timer = window.setInterval(() => document.hidden || useAir.getState().goOn(), (SLOWLY + LASTS) * 1000);
    return () => window.clearInterval(timer);
  }, [flows]);

  useFrame((_, dt) => {
    const { current: going } = way;
    if (!going) return;
    going.gone = Math.min(going.gone + dt / going.takes, 1);
    const part = going.gone * going.gone * (3 - 2 * going.gone);
    const look = going.gone < 1 ? between(going.from, going.to, part) : going.to;
    // shadows cannot turn from one side to the other: they fade, and come back on the other side
    if (going.turns && going.gone < 1) look.sun = part < 0.5 ? going.from.sun * (1 - 2 * part) : going.to.sun * (2 * part - 1);
    AIR.uTurned.value = going.turns && going.gone < 1 ? Math.abs(1 - 2 * part) : 1;
    if (part >= 0.5 && useDaylight.getState().from !== going.light) useDaylight.setState({ from: going.light });
    now.current = look;
    wear(look);
    if (going.gone >= 1) way.current = null;
    invalidate();
  }, -3);
  return null;
}
