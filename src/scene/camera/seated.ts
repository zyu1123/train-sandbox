import * as THREE from 'three';
import type { Room } from '../trains/cabs';
import type { Course } from './steering';

/**
 * Whoever sits inside a train looks round by dragging, and sees more or less
 * at once with the wheel. In a cab, W and S lean forwards and back, and A and
 * D change to the seat on the other side. In a saloon, W and S get up and walk
 * along the aisle, and A and D sit down at the nearest window on that side.
 */

/** How wide the view is from top to bottom, in degrees: at first, and at the least and the most. */
const [USUAL, NARROW, WIDE] = [72, 18, 88];
/** Nearer than this nothing is seen. It is the edge of a table or the frame of a window that is this near. */
const NEAR = 0.35;
/** How many times as far back one can go, if at all: then all of a large table is to be seen. */
const FARTHEST = 50;
/** How far one can look up or down. */
const STEEP = 1.35;
/** Radians in a second with a key, millimetres in a second leaning and walking, and seconds to get up or sit down, more or less. */
const [TURN, LEAN, WALK, SETTLE] = [1.3, 4, 11, 0.16];
/** From this much of a push on, a key for one side means the seat there. */
const MEANT = 0.3;
/** What the wheel does in one of its steps, which are 100 on most. */
const STEP = 0.0012;

export class Seated {
  /** To the left and up from straight ahead. */
  yaw = 0;
  pitch = 0;
  fov = USUAL;
  /** So many times as far off as at first, where there is room for that. */
  back = 1;
  /** Where the eyes are, in the vehicle's own frame, and where they are going. */
  readonly at = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private seat = new THREE.Vector3();
  private stands = false;

  constructor(private readonly room: Room) {
    this.sit(room.seats[0]);
    this.at.copy(this.to);
    this.pitch = room.pitch;
    this.fov = room.fov ?? USUAL;
    // towards the window, which is on the side where the seat is
    this.yaw = -Math.sign(this.seat.z) * (room.yaw ?? 0);
  }

  /** Look the same way as from another place, on the side of it where z is `side`, and take in as much if it `keeps` that. */
  like(other: Seated, side: number, keeps: boolean): void {
    const { room } = this;
    this.sit(room.seats.find(([, , z]) => z * side > 0) ?? room.seats[0]);
    this.at.copy(this.to);
    [this.yaw, this.pitch] = [other.yaw, other.pitch];
    if (!keeps) return;
    this.fov = (room.fov ?? USUAL) * (other.fov / (other.room.fov ?? USUAL));
    this.back = other.back;
  }

  private sit(seat: readonly [number, number, number]): void {
    this.seat.set(...seat);
    this.to.copy(this.seat);
    this.stands = false;
  }

  /** How far it turns while the mouse goes over the height of the page. From a seat, what is under the mouse stays there; round a vehicle it is as at the table. */
  get grain(): number {
    return this.room.free ? 2 * Math.PI : THREE.MathUtils.degToRad(this.fov);
  }

  turn(left: number, up: number): void {
    this.yaw += left;
    this.pitch = THREE.MathUtils.clamp(this.pitch + up, -STEEP, STEEP);
  }

  widen(times: number): void {
    const { free, fov = USUAL } = this.room;
    if (free && (this.back > 1 || (times > 1 && this.fov >= fov))) this.back = THREE.MathUtils.clamp(this.back * times, 1, FARTHEST);
    else this.fov = THREE.MathUtils.clamp(this.fov * times, NARROW, free ? fov : WIDE);
  }

  /** Look round with the mouse, a finger or the wheel, and call `changed` each time. Returns what ends that. */
  static listen(page: HTMLElement, whose: () => Seated | null, changed: () => void): () => void {
    const ended = new AbortController();
    const { signal } = ended;
    let held: { id: number; x: number; y: number } | null = null;
    page.addEventListener('pointerdown', ({ pointerId: id, clientX: x, clientY: y }) => void (held ??= { id, x, y }), { signal });
    window.addEventListener('pointermove', ({ pointerId, clientX: x, clientY: y }) => {
      const gaze = whose();
      if (held?.id !== pointerId || !gaze) return;
      const grain = gaze.grain / Math.max(page.clientHeight, 1);
      gaze.turn((x - held.x) * grain, (y - held.y) * grain);
      held = { id: pointerId, x, y };
      changed();
    }, { signal });
    for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, ({ pointerId }) => void (held?.id === pointerId && (held = null)), { signal });
    page.addEventListener('wheel', (e) => {
      e.preventDefault();
      whose()?.widen(Math.exp(e.deltaY * STEP));
      changed();
    }, { signal, passive: false });
    return () => ended.abort();
  }

  /** Go on for `dt` seconds with the keys that are held. Returns whether anything still moves. */
  step(course: Course | null, dt: number): boolean {
    const { room } = this;
    if (course) {
      const { ahead, aside, round, nearer } = course;
      this.turn(-round * TURN * dt, 0);
      this.widen(2.2 ** (-nearer * dt));
      if (Math.abs(aside) > MEANT) this.change(aside > 0 ? 1 : -1);
      else if (room.aisle && ahead) this.walk(ahead, dt);
      else if (room.lean) this.to.x = THREE.MathUtils.clamp(this.to.x + ahead * Math.max(LEAN, room.lean / 2) * dt, this.seat.x - room.lean, this.seat.x + room.lean);
    }
    const missing = this.at.distanceTo(this.to);
    this.at.lerp(this.to, 1 - Math.exp(-dt / SETTLE));
    return !!course || missing > 0.02;
  }

  /** To the nearest seat on the side that is right or left of where one looks. */
  private change(aside: 1 | -1): void {
    const side = aside * (Math.cos(this.yaw) < 0 ? -1 : 1);
    if (!this.stands && Math.sign(this.seat.z) === side) return;
    const there = this.room.seats.filter(([, , z]) => Math.sign(z) === side).sort((a, b) => Math.abs(a[0] - this.at.x) - Math.abs(b[0] - this.at.x));
    if (there.length) this.sit(there[0]);
  }

  private walk(ahead: number, dt: number): void {
    const { y, from, to, z = 0 } = this.room.aisle!;
    this.stands = true;
    // not before one has got up, as there is a table in the way
    const isUp = Math.abs(this.at.z - z) < 2.5;
    const way = Math.cos(this.yaw) < 0 ? -1 : 1;
    this.to.set(THREE.MathUtils.clamp(this.to.x + (isUp ? ahead * way * WALK * dt : 0), from, to), y, z);
  }

  /** Put the camera there, in a vehicle that stands like this. */
  through(camera: THREE.PerspectiveCamera, vehicle: THREE.Matrix4, target: THREE.Vector3): void {
    if (camera.fov !== this.fov || camera.near !== NEAR) Object.assign(camera, { fov: this.fov, near: NEAR }).updateProjectionMatrix();
    camera.position.copy(this.at).applyMatrix4(vehicle);
    camera.quaternion.setFromRotationMatrix(vehicle).multiply(turned.setFromEuler(angles.set(this.pitch, this.yaw - Math.PI / 2, 0, 'YXZ')));
    target.set(0, 0, -FOCUS).applyQuaternion(camera.quaternion).add(camera.position);
  }
}

/** What is further off than this, more or less, is drawn a little paler, as from the front window. */
const FOCUS = 400;
const turned = new THREE.Quaternion();
const angles = new THREE.Euler();
