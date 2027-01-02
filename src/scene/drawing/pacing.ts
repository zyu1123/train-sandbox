import { create } from 'zustand';
import { jot, recall } from '../../app/memo';
import { Card } from './card';
import { Pace } from './pace';
import { CHOICES, type Choice, type Grade, type Step } from './quality';

/** What has been learnt about this computer is kept, and the next time starts with it. So is how whoever plays wants to have it. */
const CARD = 'train-sandbox:pace';
const QUALITY = 'train-sandbox:quality';

/** Some cards say by their name how much is to be expected of them: next to nothing if there is none at all, not much if they are only a corner of the processor, and a lot. */
const NAMES: [name: RegExp, able: number][] = [
  [/swiftshader|llvmpipe|basic render/i, 0.3],
  [/intel.*\b(u?hd|gma)\b|iris(?!.*xe)|radeon.*\b(graphics|vega)\b|radeon r\d/i, 2],
  [/\bapple m\d|\brtx\b|radeon rx [6-9]\d{3}/i, 16],
];

/** What the graphics card calls itself. */
export function cardName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
}

interface Pacing {
  pace: Pace;
  /** How the scene is drawn at the moment. */
  step: Step;
  choice: Choice;
  /** What is behind the windows of a train is only drawn, if that can be. */
  thrifty: boolean;
  choose(choice: Choice): void;
  /** Begin with what the name of the graphics card says, unless this computer is known already. */
  meet(gl: WebGLRenderingContext | WebGL2RenderingContext): void;
  /** Take over what the pace has come to. */
  settle(): void;
  /** There is another layout on the table. */
  renew(): void;
}

/** That begins with the coarsest grade. It does not end before the finest, as the trains have to be made anew for it each time. */
const saves = (grade: Grade, before: boolean): boolean => grade === 'smooth' || (before && grade === 'balanced');

export const usePace = create<Pacing>()((set, get) => {
  const known = Card.from(recall(CARD));
  const choice = CHOICES.find((one) => one === recall(QUALITY)) ?? 'auto';
  const pace = new Pace(known ?? undefined, choice);
  /** While something else keeps the card from its work, nothing is learnt about the card itself. */
  const remember = (): void => {
    if (!pace.card.isHeldUp) jot(CARD, String(pace.card));
  };
  return {
    pace,
    step: pace.step,
    choice,
    thrifty: saves(pace.step.grade, false),
    choose: (wanted) => {
      jot(QUALITY, wanted);
      pace.choose(wanted);
      set({ choice: wanted, step: pace.step, thrifty: saves(pace.step.grade, false) });
    },
    meet: (gl) => {
      const own = known ? '' : cardName(gl);
      const able = NAMES.find(([name]) => name.test(own))?.[1];
      if (able) pace.card = new Card(able);
    },
    settle: () => {
      if (get().step === pace.step) return;
      set({ step: pace.step, thrifty: saves(pace.step.grade, get().thrifty) });
      remember();
    },
    renew: () => {
      pace.renew();
      remember();
    },
  };
});
