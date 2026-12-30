import { type PieceDef, engineShed, turntable } from './kit';

/**
 * Turntables, and the sheds that stand round them. Either maker sells a table
 * for engines of up to 24 m. The larger ones are of 30 m, like those that the
 * heaviest engines of China need, and nobody sells them, nor these sheds: they
 * have the size that the places of a table leave them.
 */

const T = turntable('TT160', 24, 106, 160, { model: { name: '電動ターンテーブルN', no: '1633' } });
const K = turntable('KTT160', 36, 108.5, 160, { system: 'k', model: { name: '電動ターンテーブル', no: '20-283' } });
const LARGE = [turntable('TT188', 24, 125, 188, { made: true }), turntable('KTT188', 24, 125, 188, { system: 'k', made: true })];

/** Three stalls each, whose doors are where there is room for posts between the tracks. */
const shedAt = (table: PieceDef, doors: number, back: number): PieceDef => engineShed(table.id.replace('TT', 'ES'), table, 3, doors, back, { made: true });

export const YARD: PieceDef[] = [T, LARGE[0], shedAt(T, 165, 320), shedAt(LARGE[0], 184, 380), K, LARGE[1], shedAt(K, 248, 448), shedAt(LARGE[1], 184, 380)];
