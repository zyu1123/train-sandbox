import { type Assembly, bar, box, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type BogieStyle, M, slabUp } from '../../kit';

/** The bogies of an ICE 1. No more of them is seen than what hangs below the skirts. */

const FRAME = paint('#55595b');
const PART = paint('#6c7072');
const COIL = paint('#7d8182');

/** Under the power cars, drawn from a photograph of one beside the platform. */
function driven(kit: Assembly): void {
  for (const s of [-1, 1]) {
    kit.add(FRAME, slabUp([[-6.4, 4.2], [-3.9, 3.15], [3.3, 3.15], [5.8, 4.2], [5.8, 4.8], [-6.4, 4.8]], 0.3, s * 6.95), box(25, 0.45, 0.7, 0, 4.02, s * 6.95));
    for (const e of [-1, 1]) {
      const x = e * 9.375;
      kit.add(FRAME, slabUp([[x - 2.7, 3.55], [x - 1, 2.35], [x + 1, 2.35], [x + 2.7, 3.55], [x + 2.7, 3.75], [x - 2.7, 3.75]], 0.45, s * 7.1));
      kit.add(PART, rod(0.8, 1.7, 'z', x, 3.2, s * 7.6, 16), bar([x - e * 0.9, 3.2, s * 7.7], [e * 5, 3.2, s * 7.7], 0.42), rod(0.36, 0.6, 'z', e * 5, 3.2, s * 7.7, 12));
      for (const d of [-2.05, 2.05]) kit.add(COIL, rod(0.75, 0.7, 'y', x + d, 4.05, s * 7.3, 12));
      // the guard before the wheel, just above the rail
      kit.add(FRAME, slabUp([[e * 13, 4.1], [e * 13.6, 4.1], [e * 13.1, 0.5], [e * 12.3, 0.55]], 0.13, s * 4.7), box(1.2, 0.5, 3, e * 13, 4.05, s * 5.8));
    }
    kit.add(PART, box(0.8, 2.4, 0.24, -1.9, 2, s * 6.2), box(0.8, 2.4, 0.24, 0.9, 2, s * 6.2), rod(0.13, 2.8, 'x', -0.5, 1.1, s * 6.2, 6));
  }
  kit.add(M.grille, box(23, 1.6, 7.6, 0, 3.7, 0), box(1.1, 0.7, 14, 3.6, 3.9, 0), box(1.1, 0.7, 14, -3.6, 3.9, 0));
}

/** Under the coaches, on coil springs, with a damper along each side against swaying at speed. */
function carrying(kit: Assembly): void {
  for (const s of [-1, 1]) {
    kit.add(FRAME, slabUp([[-6.4, 3.95], [-4.4, 2.95], [4.4, 2.95], [6.4, 3.95], [6.4, 4.7], [-6.4, 4.7]], 0.3, s * 6.8), box(20.4, 0.42, 0.7, 0, 4.05, s * 6.8));
    for (const e of [-1, 1]) {
      const x = e * 7.81;
      kit.add(FRAME, slabUp([[x - 2.2, 3.35], [x - 0.8, 2.05], [x + 0.8, 2.05], [x + 2.2, 3.35], [x + 2.2, 3.55], [x - 2.2, 3.55]], 0.4, s * 6.9));
      kit.add(PART, rod(0.68, 1.4, 'z', x, 2.875, s * 7.3, 14), rod(0.27, 1.9, 'y', x + e * 1.3, 3.4, s * 7.9, 8));
      for (const d of [-1.6, 1.6]) kit.add(COIL, rod(0.6, 0.8, 'y', x + d, 3.9, s * 7, 10));
      kit.add(COIL, rod(0.95, 1.5, 'y', e * 1.5, 3.85, s * 7.5, 12));
    }
    kit.add(PART, rod(0.3, 5.2, 'x', 0.4, 3, s * 8.05, 10), box(0.4, 1.3, 0.6, 3.3, 3.5, s * 7.9), box(0.4, 1.3, 0.6, -2.4, 3.5, s * 7.9));
  }
  kit.add(M.grille, box(19, 1.4, 7.6, 0, 3.6, 0), box(1.1, 0.7, 13.8, 3.4, 3.8, 0), box(1.1, 0.7, 13.8, -3.4, 3.8, 0));
}

const WHEELS = ['#a9a69e', '#5f5e5b', '#4a4946'] as const;
export const TRUCK_401: BogieStyle = { base: 18.75, wheel: 3.25, frame: 'none', wheels: [...WHEELS], own: driven };
export const TRUCK_801: BogieStyle = { base: 15.62, wheel: 2.875, frame: 'none', wheels: [...WHEELS], own: carrying };
