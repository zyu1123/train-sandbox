import { here } from './country';
import type { SignPen } from './pen';
import { INKS, waves } from './shell';
import { type Drawing, drawing } from './sheet';
import { TOWN } from './town';

/** Hoardings for things that nobody sells: they hang on roofs and along platforms. */

const { red, cream, navy, brown } = INKS;

export const cider = (): Drawing =>
  drawing('advert:cider', 27, 14, (pen) => {
    pen.ground('#5f9fb8').poly([[0, 0], [27, 0], [27, 4], [0, 1]], '#efe6cf');
    for (let i = 0; i < 22; i++) pen.disc(1 + ((i * 47) % 250) / 10, 2 + ((i * 31) % 115) / 10, 0.25 + (i % 4) * 0.12, '#b9dbe0');
    pen.ctx.save();
    pen.ctx.translate(4.8, 6.8);
    pen.ctx.rotate(-0.22);
    pen.round(-1.8, 1.8, -5.6, 2, 0.8, '#3f8a6b').poly([[-1.8, 1.4], [1.8, 1.4], [0.75, 4.2], [-0.75, 4.2]], '#3f8a6b').fill(-0.75, 0.75, 4, 5.6, '#3f8a6b').fill(-0.95, 0.95, 5.3, 6, red);
    pen.fill(-1.8, 1.8, -3.6, 0.4, cream).disc(0, -1.6, 1.3, red).fill(-1.3, -0.8, -5, 1.2, '#8fc4a8');
    pen.ctx.restore();
    pen.text(here(`${TOWN}サイダー`, '橘子汽水', 'LEMON SODA'), 17.6, 8.4, 3.7, cream, { edge: [navy, 0.13], max: 17.6 }).text(here('さわやか、しゅわっと。', '清凉爽口 真解渴', 'cool and full of bubbles'), 17.6, 3.7, 1.5, navy, { type: 'round', max: 16 });
  }, 13);

export const spa = (): Drawing =>
  drawing('advert:spa', 30, 13, (pen) => {
    pen.ground('#e9b45c').disc(23, 7.2, 4, '#d9583a').poly([[0, 0], [0, 4], [7, 9.4], [11.5, 5.2], [16, 8], [24, 2.6], [30, 5], [30, 0]], '#5a7f86').poly([[5.2, 8], [7, 9.4], [8.7, 7.8], [7.4, 8.2], [6.6, 7.6]], cream);
    waves(pen, 0, 30, -0.6, 2, 1.5, '#2f6f84', '#a9cdd0');
    pen.text(here('かぜのおか温泉', '青山温泉', 'SPRING HILL SPA'), 12.8, 10.4, 3.4, cream, { type: 'brush', edge: ['#7d2f26', 0.12], max: 22.4 }).text(here('電車で 40分', '火车 40 分钟', '40 min by train'), 6.4, 3.4, 2, cream, { type: 'round', edge: ['#2f4f58', 0.14], max: 11 });
    for (const x of [25.6, 26.9, 28.2]) pen.line([[x, 9.6], [x + 0.4, 10.4], [x - 0.2, 11.2], [x + 0.2, 12]], 0.3, red);
    pen.ctx.lineWidth = 0.4;
    pen.disc(26.9, 9, 1.9, red, 0.7).disc(26.9, 9.2, 1.4, '#e9b45c', 0.45);
  }, 12);

export const milk = (): Drawing =>
  drawing('advert:milk', 27, 13, (pen) => {
    pen.ground('#e9d9a8').poly([[0, 0], [0, 3.4], [8, 5.4], [17, 3.2], [27, 5], [27, 0]], '#8fa861');
    // a cow
    pen.round(3.2, 9.6, 4.2, 8, 1.3, cream).disc(4.9, 6.6, 1.1, brown, 0.8).disc(8, 5.6, 0.9, brown, 0.7).round(1.2, 3.8, 6.6, 9, 0.8, cream).disc(1.7, 7.2, 0.6, '#d9a08a', 0.45).disc(2.6, 8.2, 0.16, '#2a1c16');
    for (const x of [4, 5, 8, 9]) pen.fill(x - 0.3, x + 0.3, 2.4, 4.6, cream);
    pen.line([[9.6, 7.4], [10.4, 6.4], [10.2, 5]], 0.25, brown);
    pen.text(here(`${TOWN}牛乳`, '鲜牛奶', 'FRESH MILK'), 18.6, 9, 3, '#2f5f9a', { type: 'round', edge: [cream, 0.12], max: 14.8 }).text(here('毎朝一本、しぼりたて', '每天一瓶 新鲜到家', 'at your door every morning'), 18.6, 5.8, 1.35, '#7a4a2d', { type: 'round', max: 14.6 });
  }, 12);

/** Two leaves of mint on one stalk. */
const mint = (pen: SignPen): void => {
  for (const s of [-1, 1]) pen.poly([[4.3, 3.4], [4.3 + s * 2.3, 4], [4.3 + s * 2.6, 6.1], [4.3 + s * 1.2, 6.7], [4.3 + s * 0.2, 5.2]], '#4c8a4a').line([[4.3, 3.4], [4.3 + s * 1.9, 5.9]], 0.2, '#f0c23a');
  pen.line([[4.3, 2.4], [4.3, 4.2]], 0.4, '#4c8a4a');
};

export const medicine = (): Drawing =>
  drawing('advert:medicine', 20, 10, (pen) => {
    pen.ground('#c23a2c').disc(4.3, 5, 3.4, '#f0c23a');
    if (here(false, false, true)) mint(pen);
    else pen.text('胃', 4.3, 5, 4, red, { type: 'heavy' });
    pen.text(here('食べすぎに', '吃得太饱？', 'One slice too many?'), 13.6, 7.3, 1.7, cream, { type: 'round', max: 10 }).text(here(`${TOWN}胃散`, '健胃茶', 'MINT TEA'), 13.6, 3.9, 3, '#f7df8a', { max: 10.4 });
  }, 12);
