import { create } from 'zustand';
import { soundtrack } from '../sound';

/**
 * A film of what is on the canvas. The panels are not on it, since they lie
 * over it as parts of the page, and so one can go on using them meanwhile.
 */

interface Film {
  /** When the camera has begun to run, in milliseconds, or null while it does not. */
  since: number | null;
}
export const useFilm = create<Film>()(() => ({ since: null }));

/** What the film can be kept as, the best first: most programs know what to do with the first of them. */
const KINDS = ['video/mp4;codecs=avc1.640034,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
/** So many bits for every dot of a picture, pictures in a second, and the fewest and the most bits for a second. */
const [BITS, RATE, LEAST, MOST] = [0.07, 60, 8e6, 40e6];
/** No film is larger than this in either direction, as that is where the encoders end. */
const LARGEST = 3840;

const kind = (): string | undefined => (typeof MediaRecorder === 'undefined' ? undefined : KINDS.find((one) => MediaRecorder.isTypeSupported(one)));
export const canFilm = (): boolean => kind() !== undefined;

let recorder: MediaRecorder | null = null;
/** The film keeps the size that it has begun with, whatever becomes of the window or of how finely things are drawn. */
let sheet: CanvasRenderingContext2D | null = null;

/** Takes the picture that has just been finished. It is gone from the canvas as soon as the browser has shown it. Returns whether the next one is wanted as well. */
export function takePicture(canvas: HTMLCanvasElement): boolean {
  if (!sheet) return false;
  const { width, height } = sheet.canvas;
  const scale = Math.min(width / canvas.width, height / canvas.height);
  const [w, h] = [canvas.width * scale, canvas.height * scale];
  // black bars, should the window have got another shape
  if (width - w > 2 || height - h > 2) sheet.fillRect(0, 0, width, height);
  sheet.drawImage(canvas, (width - w) / 2, (height - h) / 2, w, h);
  return true;
}

/** Begin a film. `done` gets it once it has ended, with what its file name ends in, or null if nothing has come of it. */
export function startFilm(canvas: HTMLCanvasElement, done: (film: Blob | null, ending: string) => void): boolean {
  const mimeType = kind();
  if (!mimeType || recorder) return false;
  const scale = Math.min(1, LARGEST / Math.max(canvas.width, canvas.height));
  // the encoders want even numbers
  const [width, height] = [canvas.width, canvas.height].map((n) => 2 * Math.floor((n * scale) / 2));
  sheet = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { alpha: false });
  if (!sheet) return false;
  const pictures = sheet.canvas.captureStream(RATE);
  const sound = soundtrack();
  const stream = new MediaStream([...pictures.getVideoTracks(), ...(sound?.stream.getAudioTracks() ?? [])]);
  const parts: Blob[] = [];
  const end = (): void => {
    for (const track of pictures.getTracks()) track.stop();
    sound?.end();
    recorder = sheet = null;
    useFilm.setState({ since: null });
  };
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: Math.min(Math.max(BITS * width * height * RATE, LEAST), MOST), audioBitsPerSecond: 192_000 });
    recorder.ondataavailable = ({ data }) => void (data.size && parts.push(data));
    // should the encoder give up half way, what there is until then is kept
    recorder.onstop = () => {
      end();
      done(parts.length ? new Blob(parts, { type: mimeType.split(';')[0] }) : null, mimeType.startsWith('video/mp4') ? 'mp4' : 'webm');
    };
    recorder.start(1000);
  } catch {
    end();
    return false;
  }
  useFilm.setState({ since: performance.now() });
  return true;
}

export function endFilm(): void {
  if (recorder?.state !== 'inactive') recorder?.stop();
}
