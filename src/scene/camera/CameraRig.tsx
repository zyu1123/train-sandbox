import { type RootState, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { powerOf, sim } from '../../app/fleet';
import { extrasOf, trainType } from '../../data/trains';
import { type Seat, type State, type ViewPreset, carNow, carryingNow, chosenTrain, seatsIn, shownNow, tableSeen, useStore } from '../../app/store';
import { useTaste } from '../../app/taste';
import { depthOf, widthOf } from '../../core/board';
import { NOWHERE } from '../../core/carry';
import { normAngle } from '../../core/math';
import { groundOf } from '../../core/terrain/ground';
import { shelter } from '../drawing/fall';
import { TRACK } from '../drawing/look';
import { running } from '../fleet/running';
import { Driver } from './driver';
import { type Area, type Stand, areaOf, frameUp, grainAt, landmarks, placesOf } from './framing';
import { offTable, overHills } from './hills';
import { Seated } from './seated';
import { type Cab, type Room, cabOf, lightCab, saloonOf } from '../trains/cabs';
import { Circling, Helm, approach, steerOver, steerRound } from './steering';
import { NEAREST, nearing, tell, useZoom } from './zoom';
import { isRoofed, roofsOf } from '../../core/terrain/roofed';
import { roofs } from '../drawing/roofs';

/** A long lens, as for photographing models: a train seen from close by keeps its shape. */
export const LENS = { fov: 18, near: 40 };

/** Which way the camera is from what it looks at. How far depends on how much there is to see. */
export const VIEWS: Record<ViewPreset, THREE.Vector3> = {
  angled: new THREE.Vector3(0, 2500, 2780),
  top: new THREE.Vector3(0, 5500, 1),
};

/** How far beyond level the view can be turned upwards. */
const UPWARDS = Math.PI / 2 + 0.7;

/** At the table, left-drag slides it, right-drag or Shift-drag turns it, and the wheel goes straight in and out. */
const AT_TABLE = {
  enablePan: true,
  zoomToCursor: false,
  minDistance: NEAREST,
  maxPolarAngle: UPWARDS,
  mouseButtons: { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE },
  touches: { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE },
};
/** Beside the train there is nothing to slide: any drag goes round it. */
const AT_TRAIN = {
  enablePan: false,
  zoomToCursor: false,
  minDistance: NEAREST,
  maxPolarAngle: UPWARDS,
  mouseButtons: { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE },
  touches: { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE },
};

/** How far off to go along with a train, unless one is nearer already, and how steeply to look down on it, as angles from straight up. */
const BESIDE = { distance: 780, steepest: 0.95, flattest: 1.35 };
/** Seconds it takes to get there. */
const FLIGHT = 0.9;
/** No train gets so many millimetres further in a second, nor its front so far from one picture to the next: something has been coupled to it there, or it has been turned round. */
const [FASTEST, JUMP] = [700, 30];
/** Height of the middle of a car above the rails. */
const MIDDLE = 12;

/** What a check has found is looked at from here, or from further off if it is larger. */
const CLOSE = 1100;
/** Seconds that the camera takes from one place at the table to the next. */
const GLIDE = 0.6;
/** Seconds in which the camera rises over a hill that is in its way, more or less. */
const RISING = 0.1;
/** A frame that took too long must not throw the camera across the table. */
const LONGEST_STEP = 0.1;
/** Whoever lets go of the table has it come to rest softly: this part of the way that is left goes by in every sixtieth of a second. */
const DAMPING = 0.14;

/** How wide the controller is with its three parts in a row, and with the line of hints beside it. */
const IN_ROW = 675;
const WITH_HINTS = IN_ROW + 12 + 600;

/** Where the bar along the top ends, which has two rows if its words are long. */
const barEnds = (): number => Math.round(document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 71);

/** Where the controller begins: so far from the bottom of the window, or further up if there are many trains in it. */
const deskBegins = (height: number, usual: number): number => Math.min(height - usual, (document.querySelector('.controller')?.getBoundingClientRect().top ?? height) - 10);

/** The parts of the window that the panels leave free, as the style sheet lays them out. */
function openAreas(width: number, height: number, { mode, drawer, admiring }: State): Area[] {
  if (admiring) return [{ left: 14, top: 14, right: width - 14, bottom: height - 14 }];
  // the slip for the size of the table is in the corner on the right, and there is no box of parts then
  if (drawer === 'size') return [{ left: 60, top: barEnds() + 29, right: Math.max(width - 500, width / 2), bottom: Math.max(height - 250, height / 2) }];
  // beside the list, beside the box of parts, or from the edge on
  const from = drawer === 'list' || drawer === 'check' ? 452 : mode === 'build' ? 290 : 14;
  const desk = width - 14 - from;
  // at the right edge there is the slider for the zoom
  const [left, top, right] = [from + 6, barEnds() + 13, width - 68];
  const { folded } = useTaste.getState();
  const plain = drawer !== null || (mode !== 'build' && folded.includes('hints'));
  const areas = folded.includes('controller')
    ? // only the tab of the controller, and the hints
      [{ left, top, right, bottom: height - (plain ? 62 : 84) }]
    : desk >= IN_ROW
      ? // a desk along the bottom, with the two lines of hints above it if there is no room beside it. An open drawer has none
        [{ left, top, right, bottom: deskBegins(height, 170) - (plain || desk >= WITH_HINTS ? 0 : 92) }]
      : // the controller in the corner: above it, or beside it
        [
          { left, top, right, bottom: deskBegins(height, 420) },
          { left, top, right: right - 350, bottom: height - 90 },
        ];
  const open = areas.filter((area) => area.right - area.left > 200 && area.bottom - area.top > 120);
  return open.length ? open : [{ left: 0, top: 0, right: width, bottom: height }];
}

/** On the way from the table to the train: how much of the way is done, and where it started, from the train. */
interface Flight {
  done: number;
  offset: THREE.Vector3;
  from: THREE.Spherical;
}

/** On the way from one place at the table to another. */
interface Glide {
  done: number;
  from: Stand;
  to: Stand;
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const between = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Where somebody sits in the chosen train: in which of its vehicles, and what that is like. At its other end there is a cab only if that end is made to lead. */
function placeIn(seat: 'drive' | 'saloon') {
  const own = chosenTrain(useStore.getState());
  const train = own && running.get(own.id);
  if (!train) return null;
  const { units, model, spec } = train;
  const type = trainType(spec.type);
  if (seat === 'saloon') {
    const found = saloonOf(type, units, carNow(useStore.getState()));
    return found && { train, model, vehicle: found.vehicle, room: found.room, cab: null, speed: 0 };
  }
  const v = sim.get(own.id)?.v ?? 0;
  const last = units.length - 1;
  const cab: Cab = cabOf(type, units[0], spec.livery);
  const vehicle = cab.vehicle ?? ((v || own.direction) < 0 && units[last].turned ? last : 0);
  lightCab(cab, extrasOf(type).includes('cab') && !own.dark?.includes('cab'), !own.dark?.includes('lamps'));
  return { train, model, vehicle, room: cab, cab, speed: Math.min(Math.abs(v) / powerOf(spec).top, 1) };
}

/** The camera stands so far beside an engine that is cut open, and it is cut so far beside the middle, where its inner works are. */
const [ASIDE, CUT] = [120, 3];
/** How much narrower the view is then than out of a seat, and how far round and up one can go without cutting it askew. */
const [TELE, ASKEW, OVER] = [0.5, 0.6, 0.5];
const sections = new Map<readonly [number, number], Room>();
/** It is looked at from either side, like out of two seats. */
function sectionOf(works: readonly [ahead: number, up: number]): Room {
  const [x, y] = works;
  let room = sections.get(works);
  if (!room) sections.set(works, (room = { seats: [[x, y, 1], [x, y, -1]], lean: 62, pitch: 0.08, fov: 38 }));
  return room;
}
/** Where the camera is fixed beside a vehicle that is not cut open, how high up it aims, and how far up it can go. */
const [MOUNTED, AIM, ABOVE] = [240, 12, 1.35];
/** So much in front of its middle everything is drawn in any case. */
const ROOM_FOR = 40;
/** And for whoever looks along the train, as much of the rest of it as comes towards the camera. */
const REST = 420;
const mounts = new Map<string, Room>();
/** All of a vehicle of that length is to be seen at first, in a picture of that shape. */
function mountOf(length: number, aspect: number): Room {
  const key = `${length}:${aspect.toFixed(1)}`;
  let room = mounts.get(key);
  if (!room) {
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan((0.6 * length) / Math.min(aspect, 1.7) / MOUNTED)) / TELE;
    mounts.set(key, (room = { seats: [[0, AIM, 1], [0, AIM, -1]], lean: length / 2, pitch: 0.2, fov, free: true }));
  }
  return room;
}

/**
 * Stand beside a vehicle and turn with it. Whatever is nearer than `near` is
 * not drawn: if that is almost as `far` as the camera is from its middle, an
 * engine is open on the side where the camera is, and one can go only a
 * little way round it. Without it, trees and houses that stand in the way are
 * left out, as far as the ground at the lower edge of the picture allows, but
 * not from further off, where they belong to what one looks at.
 */
function standBy(gaze: Seated, camera: THREE.PerspectiveCamera, vehicle: THREE.Matrix4, target: THREE.Vector3, usual: number, cut?: number): void {
  const far = usual * gaze.back;
  const isCut = cut !== undefined;
  if (isCut) gaze.yaw = THREE.MathUtils.clamp(gaze.yaw, -ASKEW, ASKEW);
  gaze.pitch = THREE.MathUtils.clamp(gaze.pitch, -0.06 / gaze.back, isCut ? OVER : ABOVE);
  const { at: { x, y, z }, yaw, pitch } = gaze;
  const side = z < 0 ? -1 : 1;
  target.set(x, y, 0);
  camera.position.set(x - side * Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, side * Math.cos(yaw) * Math.cos(pitch) * far).applyMatrix4(vehicle);
  target.applyMatrix4(vehicle);
  camera.up.set(0, 1, 0);
  // over a hill, and not through it
  if (!isCut) camera.position.y += overHills(groundOf(useStore.getState().layout), camera.position);
  camera.lookAt(target);
  const fov = gaze.fov * TELE;
  const near = cut ?? clearance(camera.position, target, THREE.MathUtils.degToRad(fov / 2), between(far - ROOM_FOR - Math.abs(Math.sin(yaw) * Math.cos(pitch)) * REST, LENS.near, THREE.MathUtils.smoothstep(gaze.back, 4, 9)));
  if (camera.fov !== fov || Math.abs(camera.near - near) > 0.5) Object.assign(camera, { fov, near }).updateProjectionMatrix();
}

/** The way from one place to another that is fixed beside a vehicle: where the camera came from as that vehicle has it, and how much room there was between what is nearest in the picture and what it looked at. */
interface Shift {
  done: number;
  eye: THREE.Vector3;
  at: THREE.Vector3;
  fov: number;
  room: number;
}
/** Seconds that it takes. */
const SHIFT = 1.1;
const [here, there] = [new THREE.Spherical(), new THREE.Spherical()];

/** Put the camera on its way to where it has just been put, round what it looks at and not through it. An engine opens or closes meanwhile. Returns whether it has arrived. */
function glideOver(shift: Shift, camera: THREE.PerspectiveCamera, vehicle: THREE.Matrix4, target: THREE.Vector3, dt: number): boolean {
  shift.done = Math.min(shift.done + dt / SHIFT, 1);
  const part = ease(shift.done);
  const into = vehicle.clone().invert();
  const [eye, at] = [camera.position.clone().applyMatrix4(into), target.clone().applyMatrix4(into)];
  here.setFromVector3(shift.eye.clone().sub(shift.at));
  there.setFromVector3(eye.clone().sub(at));
  const room = between(shift.room, there.radius - camera.near, part);
  const round = normAngle(there.theta - here.theta);
  // from far away most of the way is made at first
  const radius = Math.exp(between(Math.log(here.radius), Math.log(there.radius), part));
  target.lerpVectors(shift.at, at, part);
  camera.position.setFromSphericalCoords(radius, between(here.phi, there.phi, part), here.theta + round * part).add(target).applyMatrix4(vehicle);
  target.applyMatrix4(vehicle);
  camera.lookAt(target);
  Object.assign(camera, { fov: between(shift.fov, camera.fov, part), near: Math.max(radius - room, 2) }).updateProjectionMatrix();
  return shift.done === 1;
}

const wasIn = (seat: Seat): boolean => seat === 'works' || seat === 'saloon';

/** How near the nearest ground in the picture is, or a little in front of the train if that is nearer. */
function clearance(from: THREE.Vector3, to: THREE.Vector3, half: number, most: number): number {
  const down = Math.asin(THREE.MathUtils.clamp((from.y - to.y) / from.distanceTo(to), -1, 1)) + half;
  const ground = down > 0.02 ? (from.y * Math.cos(half)) / Math.sin(Math.min(down, Math.PI / 2)) : Infinity;
  return Math.max(Math.min(0.9 * ground, most), 2);
}

/** Everything that moves the camera: the mouse, the keys, the buttons for a view, what is pointed out on the table, and the chosen train if the viewer goes along with it. */
export function CameraRig() {
  const view = useStore((s) => s.view);
  const seat = useStore((s) => s.seat);
  const chosen = useStore((s) => s.chosen);
  const shown = useStore(shownNow);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const page = useThree((s) => (s.events.connected as HTMLElement | undefined) ?? s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const set = useThree((s) => s.set);
  const get = useThree((s) => s.get);
  const flight = useRef<Flight | null>(null);
  const glide = useRef<Glide | null>(null);
  /** Somebody has hold of the camera with the mouse. */
  const held = useRef(false);
  const circling = useRef(new Circling());
  /** How somebody looks round inside the train, and in what. */
  const inside = useRef<{ gaze: Seated; room: Room } | null>(null);
  /** Beside which vehicle the camera is fixed, and how it looks at that. */
  const post = useRef<{ place: string; seat: Seat; gaze: Seated } | null>(null);
  /** What the last picture was taken from, unless that was inside a train, and the way from there to such a place. */
  const seen = useRef<{ eye: THREE.Vector3; at: THREE.Vector3; fov: number; near: number } | null>(null);
  const shift = useRef<Shift | null>(null);
  /** How a vehicle was last looked at from beside it, and the seat in the picture before this one: whoever has only had a look inside comes back to that. */
  const kept = useRef<{ place: string; gaze: Seated } | null>(null);
  const came = useRef<Seat>('table');
  /** Where the camera was at the table, for as long as the viewer is aboard a train. */
  const home = useRef<Stand | null>(null);
  /** How much higher the camera is than whoever moves it has put it, and how much of that is because of a hill. */
  const lift = useRef(0);
  const risen = useRef(0);
  /** Where the vehicle that one goes along with was in the last picture. */
  const last = useRef<{ x: number; y: number } | null>(null);

  const controls = useMemo(() => {
    const orbit = new OrbitControls(camera);
    // the mouse moves it between two pictures as well, and then it must not take the height that has been added for its own
    const update = orbit.update.bind(orbit);
    orbit.update = (dt) => {
      camera.position.y -= lift.current;
      const moved = update(dt);
      camera.position.y += lift.current;
      return moved;
    };
    return Object.assign(orbit, { enableDamping: true, dampingFactor: DAMPING, screenSpacePanning: false, ...AT_TABLE });
  }, [camera]);

  useLayoutEffect(() => {
    const changed = (): void => invalidate();
    // whoever takes hold of the table goes where they want to
    const taken = (): void => {
      glide.current = null;
      useZoom.setState({ wanted: null });
      held.current = true;
    };
    const left = (): void => {
      held.current = false;
      invalidate();
    };
    controls.connect(page);
    controls.addEventListener('change', changed);
    controls.addEventListener('start', taken);
    controls.addEventListener('end', left);
    set({ controls });
    return () => {
      controls.removeEventListener('change', changed);
      controls.removeEventListener('start', taken);
      controls.removeEventListener('end', left);
      controls.disconnect();
    };
  }, [controls, page, invalidate, set]);

  /** Put the camera where it would be if there were neither hills nor a table. Whatever moves it goes on from there. Returns how far it had risen over a hill. */
  const comeDown = (): number => {
    const before = risen.current;
    camera.position.y -= lift.current;
    lift.current = risen.current = 0;
    return before;
  };

  const driver = useMemo(() => new Driver(), []);
  const helm = useMemo(() => new Helm(), []);
  useEffect(
    () =>
      helm.listen(() => {
        glide.current = null;
        useZoom.setState({ wanted: null });
        invalidate();
      }),
    [helm, invalidate],
  );

  useEffect(
    () =>
      useZoom.subscribe(({ wanted }) => {
        if (wanted === null) return;
        glide.current = null;
        invalidate();
      }),
    [invalidate],
  );

  // far enough off to see all of the table
  const board = useStore((s) => s.layout.board);
  useLayoutEffect(() => {
    controls.maxDistance = Math.max(13000, 4.5 * Math.hypot(widthOf(board), depthOf(board)));
  }, [controls, board]);

  // while everything on the table is moved it is the table that goes the other way, and whoever stands at it with it
  const gone = useStore((s) => carryingNow(s)?.way ?? NOWHERE);
  const went = useRef(NOWHERE);
  useLayoutEffect(() => {
    const [dx, dz] = [went.current.x - gone.x, gone.y - went.current.y];
    went.current = gone;
    if (!dx && !dz) return;
    const moving = glide.current;
    for (const spot of [camera.position, controls.target, ...(moving ? [moving.from.from, moving.from.at, moving.to.from, moving.to.at] : [])]) {
      spot.x += dx;
      spot.z += dz;
    }
    camera.updateMatrixWorld();
  }, [gone, camera, controls]);

  /** On the way to the front of the train from wherever the camera is. */
  const takeOff = (): void => {
    flight.current = {
      done: 0,
      offset: controls.target.clone(),
      from: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),
    };
    controls.enabled = false;
  };

  // from one train to another it is the same way as from the table, and from one vehicle to another
  const beside = useStore((s) => (s.seat === 'beside' || s.seat === 'orbit' ? s.car : 0));
  useLayoutEffect(() => {
    comeDown();
    const here = (): Stand => ({ from: camera.position.clone(), at: controls.target.clone() });
    if (seat === 'table') {
      if (!home.current) return;
      glide.current = { done: 0, from: here(), to: home.current };
      home.current = null;
      invalidate();
      return;
    }
    glide.current = null;
    home.current ??= here();
    if (seat === 'beside' || seat === 'orbit') {
      circling.current = new Circling();
      last.current = null;
      const isBack = wasIn(came.current);
      if (!isBack) takeOff();
      Object.assign(controls, AT_TRAIN, { enabled: isBack });
      invalidate();
      return () => {
        flight.current = null;
        Object.assign(controls, AT_TABLE, { enabled: true });
      };
    }
    if (seat === 'drive' || seat === 'saloon' || seat === 'works' || seat === 'along') {
      const before = here();
      controls.enabled = false;
      return () => {
        inside.current = null;
        if (chosen !== null) running.get(chosen)?.model.enter(null);
        controls.enabled = true;
        Object.assign(camera, LENS).updateProjectionMatrix();
        camera.up.set(0, 1, 0);
        camera.position.copy(before.from);
        controls.target.copy(before.at);
      };
    }
    if (seat === 'cab') {
      const before = here();
      const getUp = driver.sit(page, invalidate);
      controls.enabled = false;
      return () => {
        getUp();
        controls.enabled = true;
        Object.assign(camera, LENS).updateProjectionMatrix();
        camera.position.copy(before.from);
        controls.target.copy(before.at);
      };
    }
  }, [seat, chosen, beside, camera, controls, driver, page, invalidate]);

  // while somebody sits in the train the mouse only looks round
  useEffect(() => {
    if (seat !== 'drive' && seat !== 'saloon' && seat !== 'works' && seat !== 'along') return;
    return Seated.listen(page, () => inside.current?.gaze ?? null, invalidate);
  }, [seat, page, invalidate]);

  // another train has been chosen, or made of it, that has no such seat
  const isThere = useStore((s) => seatsIn(s).includes(s.seat));
  useEffect(() => {
    if (!isThere) useStore.getState().setSeat('table');
  }, [isThere]);

  useEffect(() => {
    // the layout and the window as they are now: neither moves the camera when it changes later
    const table = useStore.getState();
    const { width, height } = get().size;
    const areas = openAreas(width, height, table);
    comeDown();
    const { from, at } = frameUp(landmarks(table.layout, view.whole), VIEWS[view.preset], LENS.fov, width, height, areas);
    glide.current = null;
    camera.position.copy(from);
    controls.target.copy(at);
    controls.update();
  }, [view, camera, controls, get]);

  // to what is pointed out, looking the same way as now: always if a check has found it, and otherwise only if not all of it is to be seen
  useEffect(() => {
    if (!shown) return;
    const table = useStore.getState();
    const { width, height } = get().size;
    const areas = openAreas(width, height, table);
    const places = placesOf(table.layout, shown);
    if (!places.length) return;
    comeDown();
    camera.updateMatrixWorld();
    const now = areaOf(places, camera, width, height);
    const isSeen = areas.some(({ left, top, right, bottom }) => now.left >= left && now.top >= top && now.right <= right && now.bottom <= bottom);
    const away = camera.position.clone().sub(controls.target);
    if (isSeen && !shown.found) return;
    const from = { from: camera.position.clone(), at: controls.target.clone() };
    const to = frameUp(places, away, LENS.fov, width, height, areas, shown.found ? CLOSE : away.length());
    glide.current = { done: 0, from, to };
    invalidate();
  }, [shown, camera, controls, get, invalidate]);

  // after the train has moved, and before anything is drawn
  useFrame((state, time) => {
    shelter.half = 0;
    roofs.dry = false;
    move(state, time);
    came.current = seat;
    if (seat !== 'works' && seat !== 'along') post.current = shift.current = null;
    const isInside = seat === 'drive' || seat === 'saloon' || seat === 'cab';
    seen.current = isInside ? null : { eye: camera.position.clone(), at: controls.target.clone(), fov: camera.fov, near: camera.near };
  }, -1);

  const move = ({ size, events }: RootState, time: number): void => {
    const dt = Math.min(time, LONGEST_STEP);
    const before = comeDown();
    if (seat === 'drive' || seat === 'saloon') {
      const place = placeIn(seat);
      if (!place) return;
      const { model, vehicle, room, cab, speed } = place;
      if (inside.current?.room !== room) inside.current = { gaze: new Seated(room), room };
      const { gaze } = inside.current;
      model.enter(vehicle, cab?.inside, cab?.bare);
      // from straight down on the left, three quarters of the way round
      if (cab?.hand) cab.hand.rotation.z = THREE.MathUtils.degToRad(225 - 270 * speed);
      const body = model.bodyOf(vehicle);
      body.updateWorldMatrix(true, false);
      const { length, width } = running.get(chosen!)!.units[vehicle];
      shelter.into.copy(body.matrixWorld).invert();
      Object.assign(shelter, { half: length / 2 + 1, wide: width / 2 + 0.5, high: 27 });
      if (gaze.step(helm.step(dt), dt)) invalidate();
      gaze.through(camera, body.matrixWorld, controls.target);
      return;
    }
    if (seat === 'works' || seat === 'along') {
      const train = chosen === null ? undefined : running.get(chosen);
      const works = train && trainType(train.spec.type).works;
      if (!train || (seat === 'works' && !works)) return;
      const vehicle = seat === 'works' ? 0 : Math.min(useStore.getState().car, train.units.length - 1);
      const room = seat === 'works' ? sectionOf(works!) : mountOf(train.units[vehicle].length, size.width / size.height);
      const body = train.model.bodyOf(vehicle);
      body.updateWorldMatrix(true, false);
      const place = `${seat}:${chosen}:${vehicle}`;
      if (post.current?.place !== place) {
        // from wherever the camera has been until now it glides over, unless somebody has sat in the train
        const from = seen.current;
        const into = body.matrixWorld.clone().invert();
        shift.current = from && { done: 0, eye: from.eye.clone().applyMatrix4(into), at: from.at.clone().applyMatrix4(into), fov: from.fov, room: from.eye.distanceTo(from.at) - from.near };
        const gaze = new Seated(room);
        if (post.current && shift.current) gaze.like(post.current.gaze, shift.current.eye.z, post.current.seat === seat);
        if (seat === 'along' && wasIn(came.current) && kept.current?.place === place) gaze.like(kept.current.gaze, kept.current.gaze.at.z, true);
        inside.current = { gaze, room };
        post.current = { place, seat, gaze };
      } else if (inside.current?.room !== room) {
        // only the window has changed
        const gaze = new Seated(room);
        gaze.like(post.current.gaze, post.current.gaze.at.z, true);
        inside.current = { gaze, room };
        post.current.gaze = gaze;
      }
      const { gaze } = inside.current!;
      if (seat === 'along') kept.current = { place, gaze };
      if (gaze.step(helm.step(dt), dt)) invalidate();
      // the hill is cut open then, and it does not rain or snow in there
      const { x, y, z } = new THREE.Vector3().setFromMatrixPosition(body.matrixWorld);
      roofs.dry = isRoofed(roofsOf(useStore.getState().layout), x, -z, y + MIDDLE);
      if (seat === 'works') standBy(gaze, camera, body.matrixWorld, controls.target, ASIDE, ASIDE - CUT);
      else standBy(gaze, camera, body.matrixWorld, controls.target, MOUNTED);
      if (shift.current) {
        if (glideOver(shift.current, camera, body.matrixWorld, controls.target, dt)) shift.current = null;
        invalidate();
      }
      return;
    }
    if (seat === 'cab') {
      if (driver.look(camera, controls.target, helm.step(dt), dt)) invalidate();
      return;
    }
    const poses = chosen === null ? undefined : running.get(chosen)?.poses;
    const front = poses?.[Math.min(useStore.getState().car, poses.length - 1)];
    if ((seat === 'beside' || seat === 'orbit') && front) {
      const { body } = front;
      const train = new THREE.Vector3(body.x, body.z + TRACK.railTop + MIDDLE, -body.y);
      const was = last.current;
      last.current = body;
      if (was && !flight.current && Math.hypot(body.x - was.x, body.y - was.y) > JUMP + FASTEST * time) takeOff();
      const going = flight.current;
      if (going) {
        if (!going.done) going.offset.sub(train);
        going.done = Math.min(going.done + dt / FLIGHT, 1);
        const part = ease(going.done);
        const { radius, phi, theta } = going.from;
        const away = new THREE.Vector3().setFromSphericalCoords(
          between(radius, Math.min(radius, BESIDE.distance), part),
          between(phi, THREE.MathUtils.clamp(phi, BESIDE.steepest, BESIDE.flattest), part),
          theta,
        );
        controls.target.copy(train).addScaledVector(going.offset, 1 - part);
        camera.position.copy(controls.target).add(away);
        if (going.done === 1) {
          flight.current = null;
          controls.enabled = true;
        }
        invalidate();
      } else {
        camera.position.add(train.clone().sub(controls.target));
        controls.target.copy(train);
        if (seat === 'orbit') {
          circling.current.step(camera.position, train, held.current, dt);
          invalidate();
        }
      }
    }
    const gliding = glide.current;
    const course = flight.current || gliding ? null : helm.step(dt);
    if (course) {
      const { position } = camera;
      const { target, minDistance, maxDistance } = controls;
      if (seat === 'table') steerOver(position, target, course, dt, useStore.getState().layout.board, grainAt(camera, target, size.height) * size.height);
      else steerRound(position, target, course, dt, minDistance, maxDistance);
      if (course.nearer) approach(position, target, course, dt, minDistance, maxDistance);
      invalidate();
    }
    const { wanted } = useZoom.getState();
    if (wanted !== null && !flight.current) {
      const away = camera.position.clone().sub(controls.target);
      const { distance, there } = nearing(away.length(), wanted, dt);
      camera.position.copy(controls.target).add(away.setLength(distance));
      if (there) useZoom.setState({ wanted: null });
      invalidate();
    }
    if (gliding) {
      gliding.done = Math.min(gliding.done + dt / GLIDE, 1);
      const part = ease(gliding.done);
      camera.position.lerpVectors(gliding.from.from, gliding.to.from, part);
      controls.target.lerpVectors(gliding.from.at, gliding.to.at, part);
      if (gliding.done === 1) glide.current = null;
      invalidate();
    }
    controls.dampingFactor = 1 - (1 - DAMPING) ** (60 * dt);
    controls.update();
    tell(camera.position.distanceTo(controls.target), controls.maxDistance);
    // kept above the table it goes on looking the same way, and so upwards; over a hill it goes on looking at the same spot
    const off = offTable(camera.position.y);
    const hill = Math.max(overHills(groundOf(tableSeen(useStore.getState()).layout), camera.position) - off, 0);
    const missing = hill - before;
    risen.current = Math.abs(missing) < 0.2 ? hill : before + missing * (1 - Math.exp(-dt / RISING));
    lift.current = off + risen.current;
    if (lift.current) {
      camera.position.y += lift.current;
      const { x, y, z } = controls.target;
      camera.lookAt(x, y + off, z);
      if (risen.current !== hill) invalidate();
    }
    // The mouse is over another spot of the table now without having moved. What it holds goes along, unless that is offered at the end of the line.
    if (course && page.matches(':hover') && !useStore.getState().ghost?.chained) {
      camera.updateMatrixWorld();
      events.update?.();
    }
  };
  return null;
}
