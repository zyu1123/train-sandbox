import { cutOut, joinedOn } from '../../../core/coupling';
import type { Topology } from '../../../core/layout';
import { getDef } from '../../../core/pieces';
import { isOverItself } from '../../../core/traffic';
import { type TrainState, tooTight, turnedRound } from '../../../core/train';
import { LONGEST_ROW, type Row, countIn, leaderOf, turnedRow } from '../../../data/trains/row';
import { t } from '../../../lang';
import {
  MOST_LOOSE, MOST_TRAINS, type Train, type TrainSpec, freeLetter, freeNumber, isLoose, nameOfTrain, rowOf, sim, specFrom, standing, trackOf, trainLength, turningOf,
} from '../../fleet';
import { canShunt, isStill } from '../../shunting';
import { dropCursor } from '../cursor';
import type { Slice } from '../state';
import { EMPTY_HANDS, toast } from '../table';
import { closed } from './looking';

/** What is done with trains in a yard: they are taken apart, and coupled together in another way. */

/** Vehicles that are coupled together, and where they are on the track. */
interface Stock {
  row: Row;
  at: TrainState;
}

/** The same the other way round. */
const aboutTurn = (topo: Topology, { row, at }: Stock): Stock => ({ row: turnedRow(row), at: turnedRound(topo, at) });

/** What is ahead of a train is always the way that its engine looks, or one of them if there are more. Returns whether these had to be turned round for that. */
function headed(topo: Topology, stock: Stock): Stock & { turned: boolean } {
  const { pulls, ahead } = leaderOf(stock.row)!;
  const turned = pulls && !ahead;
  return { ...(turned ? aboutTurn(topo, stock) : stock), turned };
}

/** Why two trains cannot be one where that would be. Null if they can. */
function whyNot(topo: Topology, spec: TrainSpec, at: TrainState): string | null {
  const track = trackOf(topo, spec);
  if (at.route.some(({ piece, path }) => tooTight(track, getDef(topo.pieces.get(piece)!.def).paths[path]))) {
    return t('这里的弯太急，挂在一起以后再慢也要半径 {mm} mm 以上的弯才过得去', { mm: turningOf(spec).least });
  }
  return isOverItself(topo, at) ? t('这一圈太短，再挂就碰到自己的车头了') : null;
}

export const coupling: Slice<'shunt' | 'uncouple' | 'coupleUp'> = (set, get) => {
  /** Put these trains in the place of those with these numbers, and take the controls of the first of them if it has an engine. */
  const exchange = (gone: readonly number[], made: readonly (Train & { at: TrainState; come: number; behind?: number; open?: number })[], told: string): void => {
    for (const id of gone) sim.delete(id);
    const trains = made.map(({ at, come, behind = 0, open = 0, ...train }): Train => {
      sim.set(train.id, { ...standing(at, come), fresh: { behind, open } });
      return { ...train, throttle: 0 };
    });
    set((s) => ({
      trains: [...s.trains.filter(({ id }) => !gone.includes(id)), ...trains].sort((a, b) => a.id - b.id),
      chosen: isLoose(trains[0].id) && !gone.includes(s.chosen!) ? s.chosen : trains[0].id,
      waiting: Object.fromEntries(Object.entries(s.waiting).filter(([id, by]) => ![Number(id), by].some((one) => gone.includes(one)))),
      toast: toast(told, true),
    }));
  };

  return {
    shunt: (on) => {
      const s = get();
      if (on === s.shunting || (on && s.admiring)) return;
      if (on && !s.trains.some(canShunt)) {
        s.notify(t('桌上没有机车拉的车：动车组和电车是整列连着的，拆不开'));
        return;
      }
      dropCursor();
      // it is done to trains that are on the table, with nothing else in hand
      set((now) => ({ shunting: on, hovered: null, ...(on && { mode: 'run', ...EMPTY_HANDS, ...closed(now) }) }));
    },

    uncouple: (id, after) => {
      const s = get();
      const { topo, trains } = s;
      const own = trains.find((train) => train.id === id);
      const moving = sim.get(id);
      const row = own && rowOf(own.spec);
      if (!own || !moving || !row || after < 1 || after >= row.length || !canShunt(own)) return;
      if (!isStill(own)) {
        s.notify(t('停稳了才能摘开'));
        return;
      }
      const { at } = moving;
      const parts = [row.slice(0, after), row.slice(after)].map((part, i) => {
        const long = trainLength(specFrom(part)!);
        return { leader: leaderOf(part)!, ...headed(topo, { row: part, at: cutOut(topo, at, i ? at.length - long : 0, long) }) };
      });
      // the engine that leads the train goes on being that train, and what is without it becomes another one
      const [first, second] = parts.map(({ leader }) => leader);
      const leads = first.pulls === second.pulls ? !first.pulls || first.ahead || !second.ahead : first.pulls;
      const [stays, leaves] = leads ? parts : [...parts].reverse();
      const { pulls } = leaves.leader;
      const free = pulls ? freeNumber(trains) : freeLetter(trains);
      if (free === null) {
        s.notify(pulls ? t('桌上最多放 {n} 列车，先收回一列再摘', { n: MOST_TRAINS }) : t('停着的车厢已经有 {n} 组了，先挂走或者收回几组', { n: MOST_LOOSE }));
        return;
      }
      const made = ({ row: now, at: there, turned }: (typeof parts)[number]) => ({ spec: specFrom(now)!, at: there, come: turned ? -moving.come : moving.come, throttle: 0 });
      const name = nameOfTrain(free);
      exchange(
        [id],
        [
          { ...own, ...made(stays), direction: stays.turned ? (-own.direction as 1 | -1) : own.direction },
          { id: free, ...made(leaves), direction: 1 },
        ],
        isLoose(free) ? t('摘开了：{n} 节留在这里，是 {name}', { n: countIn(leaves.row), name }) : t('摘开了：分出来的是 {name}', { name }),
      );
    },

    coupleUp: (id, end, other, its) => {
      const s = get();
      const { topo, switches, trains } = s;
      const [own, theirs] = [id, other].map((one) => trains.find((train) => train.id === one));
      const [moving, there] = [sim.get(id), sim.get(other)];
      if (!own || !theirs || !moving || !there) return;
      const mine: Stock = { row: rowOf(own.spec), at: moving.at };
      const turns = end === its;
      const found: Stock = { row: rowOf(theirs.spec), at: there.at };
      const facing = turns ? aboutTurn(topo, found) : found;
      const [ahead, behind] = end > 0 ? [facing, mine] : [mine, facing];
      const row = [...ahead.row, ...behind.row];
      const spec = specFrom(row)!;
      const count = countIn(row);
      const joined = joinedOn(topo, switches, ahead.at, behind.at, trainLength(spec));
      const why = count > LONGEST_ROW ? t('太长了，一列最多 {n} 节', { n: LONGEST_ROW }) : joined ? whyNot(topo, spec, joined.train) : t('两边没有对在一条线上，挂不了');
      if (why || !joined) {
        // it stands right before the other one then
        Object.assign(moving, { v: 0, a: 0, claim: 0, cleared: [] });
        set((now) => ({ trains: now.trains.map((train) => (train.id === id && train.throttle ? { ...train, throttle: 0 } : train)) }));
        s.notify(why!);
        return;
      }
      // the one with an engine goes on being that train, or the one that somebody drives
      const isMine = isLoose(id) === isLoose(other) ? s.chosen === id || (s.chosen !== other && id < other) : !isLoose(id);
      const kept = isMine ? own : theirs;
      const made = headed(topo, { row, at: joined.train });
      const turned = made.turned !== (!isMine && turns);
      const come = (isMine ? moving : there).come;
      const lead = countIn(ahead.row);
      exchange(
        [id, other],
        [{
          ...kept, spec: specFrom(made.row)!, at: made.at, direction: turned ? (-kept.direction as 1 | -1) : kept.direction, come: turned ? -come : come,
          behind: made.turned ? count - lead : lead, open: joined.open,
        }],
        t('挂上了，现在一共 {n} 节', { n: count }),
      );
    },
  };
};
