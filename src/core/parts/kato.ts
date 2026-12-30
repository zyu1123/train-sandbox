import {
  type Bridge, LEVEL, type Model, type PieceDef, type Rest, type Tint, crossing, crossover, curve, double, doubleCurve, scissors, stop, straight, turnout, wye,
} from './kit';

/**
 * Track of the size of KATO's Unitrack. Its bed is wider than that of T, two
 * tracks lie 33 mm apart, the radii of the curves step by 33 mm as well, and
 * the straights are parts of one of 248 mm. The names are those that are
 * printed on the packs.
 */

/** A part of Unitrack as the catalogue has it. */
const uni = (name: string, no: string): Model => ({ name, no });

/** Its name in the app is the maker's with a K before it, unless two parts have the same one. */
const k = (name: string, no: string, rest: Rest = {}): Rest => ({ system: 'k', model: uni(name, no), ...rest });

/** On sleepers of concrete, which the maker says at the end of the name. */
const PC = { bed: 'pc' } as const;

type Straight = readonly [length: number, no: string];
type Curve = readonly [radius: number, angle: number, no: string];

const straights = (all: readonly Straight[], end = '', rest: Rest = {}): PieceDef[] =>
  all.map(([length, no]) => straight(`KS${length}${end}`, length, k(`S${length}${end}`, no, rest)));
const curves = (all: readonly Curve[], end = '', rest: Rest = {}): PieceDef[] =>
  all.map(([radius, angle, no]) => curve(`KR${radius}-${angle}${end}`, radius, angle, k(`R${radius}-${angle}${end}`, no, rest)));

const SINGLE: PieceDef[] = [
  ...straights([[248, '20-000'], [186, '20-010'], [124, '20-020'], [64, '20-030'], [62, '20-040'], [45.5, '20-091'], [38, '20-092'], [33, '20-092'], [29, '20-091']]),
  ...curves([
    [718, 15, '20-150'], [481, 15, '20-160'], [381, 30, '20-140'], [348, 45, '20-132'], [348, 30, '20-130'], [315, 45, '20-120'], [315, 15, '20-121'],
    [282, 45, '20-110'], [282, 15, '20-111'], [249, 45, '20-100'], [249, 15, '20-101'], [216, 45, '20-170'], [216, 15, '20-171'],
    // the small curves, for short vehicles only
    [183, 45, '20-172'], [150, 45, '20-174'], [117, 45, '20-176'],
  ]),
  ...straights([[248, '20-007'], [186, '20-017'], [124, '20-028'], [64, '20-038'], [62, '20-054']], 'PC', PC),
  ...curves([[718, 15, '20-152'], [348, 45, '20-135'], [315, 45, '20-124'], [282, 45, '20-114']], 'PC', PC),
];

/** Their length can be drawn out. */
const SLIDES = [
  straight('KS78S', 78, k('S78S', '20-050', { stretch: [78, 108] })),
  straight('KS78SPC', 78, k('S78SPC', '20-058', { ...PC, stretch: [78, 108] })),
];

/** One end of this takes the joints of T. */
export const ADAPTER = straight('KS62J', 62, k('S62J', '20-045', { joints: ['k', 't'] }));

/** Over a pit in a yard: one to rake out the fire of an engine into, and one to look at it from below. */
const PITS = [
  straight('KS186P', 186, k('S186P', '20-015', { pit: 'ash' })),
  straight('KS186P-O', 186, k('S186P', '20-016', { pit: 'open' })),
];

const STOPS = [
  stop('KE62A', 62, k('S62B-A', '20-046', { buffers: 'block' })),
  stop('KE62B', 62, k('S62B-B', '20-047', { buffers: 'heap' })),
  stop('KE50C', 50.5, k('S50B-C', '20-048', { buffers: 'frame' })),
  stop('KE62A-PC', 62, k('S62B-APC', '20-066', { ...PC, buffers: 'block' })),
  stop('KE62B-PC', 62, k('S62B-BPC', '20-067', { ...PC, buffers: 'heap' })),
];

const HANDS = ['L', 'R'] as const;

/** By how sharply they branch off, which is given in numbers as with real ones: No. 4 and No. 6 both go off at 15 degrees, the first of them on the tighter curve. The last ones are for short vehicles. */
const POINTS: PieceDef[] = [
  ...HANDS.map((hand, i) => turnout(`KEP481-15${hand}`, 126, 481, 15, hand, k(`EP481-15${hand}`, ['20-220', '20-221'][i]))),
  ...HANDS.map((hand, i) => turnout(`KEP718-15${hand}`, 186, 718, 15, hand, k(`EP718-15${hand}`, ['20-202', '20-203'][i]))),
  ...HANDS.map((hand, i) => turnout(`KEP718-15${hand}PC`, 186, 718, 15, hand, k(`EP718-15${hand}PC`, ['20-214', '20-215'][i], PC))),
  ...HANDS.map((hand, i) => turnout(`KEP150-45${hand}`, 124, 150, 45, hand, k(`EP150-45${hand}`, ['20-240', '20-241'][i]))),
  wye('KEP481-15Y', 481, 15, k('EP481-15Y', '20-222')),
  ...HANDS.map((hand, i) => crossover(`KSX248${hand}`, 248, hand, [361.36, 16.01], k(`SX248${hand}`, ['20-230', '20-231'][i], PC))),
  scissors('KWX310', 310, k('WX310', '20-210'), [583.18, 12.88]),
];

const CROSSINGS: PieceDef[] = [
  crossing('KX90', 33, 33, 90, 'L', k('X90', '20-320')),
  ...HANDS.map((hand, i) => crossing(`KX15${hand}`, 186, 186 / Math.cos(Math.PI / 12), 15, hand, k(`X15${hand}`, ['20-300', '20-301'][i]))),
];

/** How far the bed of a double line reaches beyond the middle of its tracks, and the deck of one on a viaduct. */
const [BED_HALF, DECK_HALF] = [12, 23.5];

const DOUBLE: PieceDef[] = [
  ...([[248, '20-004'], [186, '20-012'], [124, '20-023'], [62, '20-042']] as const).map(([length, no]) =>
    double(`KWS${length}PC`, length, k(`WS${length}PC`, no, { ...PC, half: BED_HALF })),
  ),
  ...([[480, 45, '20-185'], [480, 22.5, '20-186'], [414, 45, '20-181'], [414, 22.5, '20-182'], [315, 45, '20-183'], [315, 22.5, '20-184']] as const).map(([radius, angle, no]) =>
    doubleCurve(`KWR${radius}-${angle}PC`, radius, angle, k(`WR${radius}/${radius - 33}-${angle}PC`, no, { ...PC, half: BED_HALF })),
  ),
  ...([[248, '20-006'], [186, '20-014'], [124, '20-025'], [62, '20-044']] as const).map(([length, no]) =>
    double(`KWS${length}S`, length, k(`WS${length}S`, no, { bed: 'slab', half: BED_HALF })),
  ),
  ...([[45, '20-187'], [22.5, '20-188']] as const).map(([angle, no]) =>
    doubleCurve(`KWR414-${angle}S`, 414, angle, k(`WR414/381-${angle}S`, no, { bed: 'slab', half: BED_HALF })),
  ),
];

/** The deck of a viaduct for one track carries plain track, so that it reaches a little further than the bed of that. */
const ON_PIERS = { frame: 'viaduct', level: LEVEL } as const;
const raised = (def: PieceDef, name: string, no: string): PieceDef => ({ ...def, ...ON_PIERS, id: `K${name}`, half: 16.2, model: uni(name, no) });

const VIADUCTS: PieceDef[] = [
  ...straights([[248, '20-400'], [186, '20-410'], [124, '20-420'], [62, '20-440']]).map((def) => raised(def, `S${def.length}V`, def.model!.no)),
  ...curves([[381, 30, '20-540'], [348, 45, '20-530'], [348, 30, '20-531'], [315, 45, '20-520'], [282, 45, '20-510'], [249, 45, '20-505']]).map((def) =>
    raised(def, `R${def.radius}-${def.angle}V`, def.model!.no),
  ),
  ...straights([[248, '20-403'], [186, '20-413'], [124, '20-424'], [62, '20-441']], '', PC).map((def) => raised(def, `S${def.length}VPC`, def.model!.no)),
  ...curves([[348, 45, '20-532'], [315, 45, '20-521'], [282, 45, '20-511']], '', PC).map((def) => raised(def, `R${def.radius}-${def.angle}VPC`, def.model!.no)),
  ...([[248, '20-401'], [186, '20-411'], [124, '20-422']] as const).map(([length, no]) =>
    double(`KWS${length}V`, length, k(`WS${length}V`, no, { bed: 'slab', half: DECK_HALF, ...ON_PIERS })),
  ),
  ...([[45, '20-544'], [22.5, '20-545']] as const).map(([angle, no]) =>
    doubleCurve(`KWR414-${angle}V`, 414, angle, k(`WR414/381-${angle}V`, no, { bed: 'slab', half: DECK_HALF, ...ON_PIERS })),
  ),
];

/** The colours of a bridge, and the number of each. The first is the one that shows in the box. */
type Coats = readonly (readonly [tint: Tint, no: string])[];

/** A bridge with nothing under it from one end to the other, in all its colours. */
const coated = (def: PieceDef, frame: Bridge, coats: Coats): PieceDef[] =>
  coats.map(([tint, no], i) => ({ ...def, frame, tint, level: LEVEL, model: uni(def.model!.name, no), ...(i ? { id: `${def.id}-${tint}`, like: def.id } : {}) }));

const BRIDGES: PieceDef[] = [
  ...coated(straight('KS248T', 248, k('S248T', '', { half: 18.5 })), 'truss', [['red', '20-430'], ['green', '20-431'], ['grey', '20-432'], ['pale', '20-428'], ['brown', '20-429']]),
  ...coated(straight('KS186T', 186, k('S186T', '', { half: 15 })), 'through', [['red', '20-450'], ['green', '20-451'], ['grey', '20-452'], ['pale', '20-449']]),
  ...coated(straight('KS124T', 124, k('S124T', '')), 'girder', [['red', '20-460'], ['green', '20-461'], ['grey', '20-462'], ['pale', '20-459']]),
  ...coated(curve('KR481-15T', 481, 15, k('R481-15T', '')), 'girder', [['red', '20-470'], ['green', '20-471'], ['grey', '20-472'], ['pale', '20-473']]),
  ...coated(curve('KR448-15T', 448, 15, k('R448-15T', '')), 'girder', [['red', '20-465'], ['green', '20-466'], ['grey', '20-467'], ['pale', '20-468']]),
  ...coated(double('KWS248T', 248, k('WS248T', '', { half: 23 })), 'truss', [['blue', '20-436'], ['pale', '20-439']]),
  ...coated(double('KWS186T', 186, k('WS186T', '', { half: 15 })), 'through', [['blue', '20-455'], ['pale', '20-456'], ['grey', '20-457']]),
];

/** The same hills as for T, over track of this system. */
const hill = (...takes: string[]) => ({ system: 'k', frame: 'tunnel', cover: takes.length > 1 ? 40 : 38, takes }) as const;

const TUNNELS: PieceDef[] = [
  straight('KTN248', 248, hill('KS248')),
  straight('KTN124', 124, hill('KS124')),
  curve('KTC315-45', 315, 45, hill('KR315-45')),
  curve('KTC282-45', 282, 45, hill('KR282-45')),
  double('KTN248-2', 248, hill('KS248', 'KS248')),
  double('KTN124-2', 124, hill('KS124', 'KS124')),
  doubleCurve('KTC315-45-2', 315, 45, hill('KR315-45', 'KR282-45')),
];

export const KATO: PieceDef[] = [...SINGLE, ...SLIDES, ADAPTER, ...PITS, ...STOPS, ...POINTS, ...CROSSINGS, ...DOUBLE, ...VIADUCTS, ...BRIDGES, ...TUNNELS];
