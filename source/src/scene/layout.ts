/**
 * Every room is a picture that is wider and taller than the screen needs.
 * This works out how much of it to show, so nothing important is cut off at any window shape.
 */
import geometry from './geometry.json';

export type Shape = 'landscape' | 'portrait';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View {
  shape: Shape;
  w: number;
  h: number;
  scale: number;
  x: number;
  y: number;
  vw: number;
  vh: number;
}

/** The part of each picture that must stay in view: x, y, width, height. */
const SAFE: Record<Shape, [number, number, number, number]> = {
  landscape: [200, 130, 1440, 820],
  portrait: [85, 78, 390, 712],
};

export const geo = geometry;
export const toBox = (b: number[]): Box => ({ x: b[0]!, y: b[1]!, w: b[2]!, h: b[3]! });

export function measure(vw = innerWidth, vh = innerHeight): View {
  const shape: Shape = vw / vh < 0.95 ? 'portrait' : 'landscape',
    { w, h } = geometry[shape],
    [sx, sy, sw, sh] = SAFE[shape];
  const cover = Math.max(vw / w, vh / h),
    scale = Math.max(cover, Math.min(vw / sw, vh / sh));
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const x = clamp(vw / 2 - (sx + sw / 2) * scale, vw - w * scale, 0),
    y = clamp(vh / 2 - (sy + sh / 2) * scale, vh - h * scale, 0);
  return { shape, w, h, scale, x, y, vw, vh };
}
