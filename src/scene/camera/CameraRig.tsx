import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sim } from '../../app/fleet';
import { type State, type ViewPreset, carryingNow, chosenTrain, shownNow, useStore } from '../../app/store';
import { depthOf, widthOf } from '../../core/board';
import { NOWHERE } from '../../core/carry';
import { normAngle } from '../../core/math';
import { groundOf } from '../../core/terrain/ground';
import { TRACK } from '../drawing/look';
import { running } from '../fleet/running';
import { type Area, type Stand, areaOf, frameUp, grainAt, landmarks, placesOf } from './framing';
import { overHills } from './hills';
import { Helm, steerOver, steerRound } from './steering';

/** A long lens, as for photographing models: a train seen from close by keeps its shape. */
export const LENS = { fov: 18, near: 40 };
/** What a driver sees through the front window. */
const WINDOW = { fov: 50, near: 2 };

/** Which way the camera is from what it looks at. How far depends on how much there is to see. */
export const VIEWS: Record<ViewPreset, THREE.Vector3> = {
  angled: new THREE.Vector3(0, 2500, 2780),
  top: new THREE.Vector3(0, 5500, 1),
};

/** At the table, left-drag slides it, right-drag or Shift-drag turns it, and the wheel zooms. */
const AT_TABLE = {
  enablePan: true,
  zoomToCursor: true,
  minDistance: 160,
  maxPolarAngle: Math.PI / 2 - 0.12,
  mouseButtons: { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE },
  touches: { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE },
};
/** Beside the train there is nothing to slide: any drag goes round it, down to the height of its windows. */
const AT_TRAIN = {
  enablePan: false,
  zoomToCursor: false,
  minDistance: 120,
  maxPolarAngle: Math.PI / 2 - 0.02,
  mouseButtons: { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE },
  touches: { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE },
};

/** How far off to go along with a train, unless one is nearer already, and how steeply to look down on it, as angles from straight up. */
const BESIDE = { distance: 780, steepest: 0.95, flattest: 1.35 };
/** Seconds it takes to get there. */
const FLIGHT = 0.9;
/** Height of the middle of a car above the rails, and of a driver's eyes. */
const MIDDLE = 12;
const EYES = 17;
/** How far ahead of the train the driver looks, and how far down over that distance. */
const AHEAD = 400;
const DOWN = 34;
/** Seconds in which the driver's look follows a turn, more or less. */
const GLANCE = 0.14;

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
const IN_ROW = 972;
const WITH_HINTS = IN_ROW + 12 + 600;

/** Where the bar along the top ends, which has two rows if its words are long. */
const barEnds = (): number => Math.round(document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 71);

/** The parts of the window that the panels leave free, as the style sheet lays them out. */
function openAreas(width: number, height: number, { mode, drawer, admiring }: State): Area[] {
  if (admiring) return [{ left: 14, top: 14, right: width - 14, bottom: height - 14 }];
  // the slip for the size of the table is in the corner on the right, and there is no box of parts then
  if (drawer === 'size') return [{ left: 60, top: barEnds() + 29, right: Math.max(width - 500, width / 2), bottom: Math.max(height - 250, height / 2) }];
  // beside the list, beside the box of parts, or from the edge on
  const from = drawer === 'list' || drawer === 'check' ? 452 : mode === 'build' ? 290 : 14;
  const desk = width - 14 - from;
  const [left, top, right] = [from + 6, barEnds() + 13, width - 22];
  const areas =
    desk >= IN_ROW
      ? // a desk along the bottom, with the two lines of hints above it if there is no room beside it. An open drawer has none
        [{ left, top, right, bottom: height - (drawer || desk >= WITH_HINTS ? 170 : 262) }]
      : // the controller in the corner: above it, or beside it
        [
          { left, top, right, bottom: height - 420 },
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

/** The front window of the chosen train as it is going, or as it is about to: where the driver's eyes are and which way they look. */
function frontWindow(): { eyes: THREE.Vector3; heading: number; lean: number } | null {
  const own = chosenTrain(useStore.getState());
  const train = own && running.get(own.id);
  if (!train) return null;
  const { units, poses, leans } = train;
  const last = units.length - 1;
  // going backwards, a train with a cab at its other end is driven from there
  const back = (sim.get(own.id)?.v || own.direction) < 0 && !!units[last].turned;
  const car = back ? last : 0;
  const { body, bogies } = poses[car];
  const about = back ? Math.PI : 0;
  const facing = body.h + about;
  // just ahead of the train, which would be in its own picture otherwise
  const reach = units[car].length / 2 + 2;
  const eyes = new THREE.Vector3(
    body.x + Math.cos(facing) * reach,
    body.z + TRACK.railTop + EYES,
    -body.y - Math.sin(facing) * reach,
  );
  // the first bogie turns into a curve before the body does, and the driver looks where the track goes
  const turning = normAngle((back ? bogies[1] : bogies[0]).h + about - facing);
  return { eyes, heading: facing + 1.4 * turning, lean: back ? -leans[car] : leans[car] };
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
  const looking = useRef<number | null>(null);
  /** Where the camera was at the table, for as long as the viewer is aboard a train. */
  const home = useRef<Stand | null>(null);
  /** How much higher the camera is than whoever moves it has put it, because of a hill. */
  const lift = useRef(0);

  const controls = useMemo(() => {
    const orbit = new OrbitControls(camera);
    return Object.assign(orbit, { enableDamping: true, dampingFactor: DAMPING, screenSpacePanning: false, ...AT_TABLE });
  }, [camera]);

  useLayoutEffect(() => {
    const changed = (): void => invalidate();
    // whoever takes hold of the table goes where they want to
    const taken = (): void => void (glide.current = null);
    controls.connect(page);
    controls.addEventListener('change', changed);
    controls.addEventListener('start', taken);
    set({ controls });
    return () => {
      controls.removeEventListener('change', changed);
      controls.removeEventListener('start', taken);
      controls.disconnect();
    };
  }, [controls, page, invalidate, set]);

  /** Put the camera where it would be if there were no hills. Whatever moves it goes on from there. */
  const comeDown = (): number => {
    const lifted = lift.current;
    camera.position.y -= lifted;
    lift.current = 0;
    return lifted;
  };

  const helm = useMemo(() => new Helm(), []);
  useEffect(
    () =>
      helm.listen(() => {
        glide.current = null;
        invalidate();
      }),
    [helm, invalidate],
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

  // from one train to another it is the same way as from the table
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
    if (seat === 'beside') {
      flight.current = {
        done: 0,
        offset: controls.target.clone(),
        from: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),
      };
      Object.assign(controls, AT_TRAIN, { enabled: false });
      return () => {
        flight.current = null;
        Object.assign(controls, AT_TABLE, { enabled: true });
      };
    }
    if (seat === 'cab') {
      const before = here();
      controls.enabled = false;
      return () => {
        looking.current = null;
        controls.enabled = true;
        Object.assign(camera, LENS).updateProjectionMatrix();
        camera.position.copy(before.from);
        controls.target.copy(before.at);
      };
    }
  }, [seat, chosen, camera, controls, invalidate]);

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
  useFrame(({ size, events }, time) => {
    const dt = Math.min(time, LONGEST_STEP);
    const lifted = comeDown();
    if (seat === 'cab') {
      const window = frontWindow();
      // the train may still be in the making, right after another layout has been put up
      if (!window) return;
      if (camera.fov !== WINDOW.fov) Object.assign(camera, WINDOW).updateProjectionMatrix();
      const { eyes, heading, lean } = window;
      const off = looking.current === null ? 0 : normAngle(looking.current - heading);
      // a train that turns back is seen from its other end at once
      const rest = Math.abs(off) > 1.5 ? 0 : off * Math.exp(-time / GLANCE);
      looking.current = heading + rest;
      camera.position.copy(eyes);
      controls.target.set(
        eyes.x + Math.cos(looking.current) * AHEAD,
        eyes.y - DOWN,
        eyes.z - Math.sin(looking.current) * AHEAD,
      );
      camera.lookAt(controls.target);
      camera.rotateZ(-0.5 * lean);
      if (Math.abs(rest) > 1e-3) invalidate();
      return;
    }
    const front = chosen === null ? undefined : running.get(chosen)?.poses[0];
    if (seat === 'beside' && front) {
      const { body } = front;
      const train = new THREE.Vector3(body.x, body.z + TRACK.railTop + MIDDLE, -body.y);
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
      }
    }
    const gliding = glide.current;
    const course = flight.current || gliding ? null : helm.step(dt);
    if (course) {
      const { position } = camera;
      const { target, minDistance, maxDistance } = controls;
      if (seat === 'table') steerOver(position, target, course, dt, useStore.getState().layout.board, grainAt(camera, target, size.height) * size.height);
      else steerRound(position, target, course, dt, minDistance, maxDistance);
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
    const wanted = overHills(groundOf(useStore.getState().layout), camera.position);
    if (wanted || lifted) {
      const missing = wanted - lifted;
      lift.current = Math.abs(missing) < 0.2 ? wanted : lifted + missing * (1 - Math.exp(-dt / RISING));
      camera.position.y += lift.current;
      camera.lookAt(controls.target);
      if (lift.current !== wanted) invalidate();
    }
    // The mouse is over another spot of the table now without having moved. What it holds goes along, unless that is offered at the end of the line.
    if (course && page.matches(':hover') && !useStore.getState().ghost?.chained) {
      camera.updateMatrixWorld();
      events.update?.();
    }
  }, -1);
  return null;
}
