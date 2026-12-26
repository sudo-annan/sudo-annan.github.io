/** The rooms themselves: pictures, their lights, the films between them, and the places you can click. */
import { projects } from '../content/projects.ts';
import type { ProjectId } from '../content/types.ts';
import { file as address } from './files.ts';
import { geo, measure, toBox, type Box, type Shape, type View } from './layout.ts';

export type Scene = 'home' | 'about' | 'shelf' | 'drawers' | 'desk' | 'projects' | 'blog' | 'screen' | Tower;
export type Tower = `tower-${ProjectId}`;
/** Each room picture, and the versions with one thing lit. */
const PICTURES: Record<Scene, Partial<Record<Shape, string>>> = {
  home: { landscape: 'home', portrait: 'home-p' },
  about: { landscape: 'about', portrait: 'about-p' },
  shelf: { landscape: 'shelf' },
  drawers: { landscape: 'drawers' },
  desk: { landscape: 'desk', portrait: 'desk-p' },
  projects: { landscape: 'projects', portrait: 'projects-p' },
  ...(Object.fromEntries(
    projects.map(({ id }) => [`tower-${id}`, { landscape: `tower-${id}`, portrait: `tower-${id}-p` }]),
  ) as Record<Tower, Record<Shape, string>>),
  blog: { landscape: 'blog', portrait: 'blog-p' },
  screen: { landscape: 'screen', portrait: 'screen-p' },
};
const LIGHTS: Partial<Record<Scene, string[]>> = {
  home: ['projects', 'about', 'blog'],
  about: ['education', 'skills', 'experience', 'contact'],
  projects: projects.map((p) => p.id),
};
const FILMS: Partial<Record<string, Shape[]>> = {
  'home-about': ['landscape', 'portrait'],
  'home-lead': ['landscape', 'portrait'],
  'home-blog': ['landscape'],
};
/** Rooms that also come as a tiny blurred picture, for the background of a close-up. */
const SOFT: Scene[] = ['home', 'projects'];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => reduced.matches;
const wait = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
/** Two frames later, so what changed is really on the screen. A tab in the background draws no frames. */
const painted = () =>
  Promise.race([new Promise<void>((f) => requestAnimationFrame(() => requestAnimationFrame(() => f()))), wait(150)]);
const smooth = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * x * (x * (6 * x - 15) + 10);
};
const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Where the picture you leave and the picture you reach stand, k of the way through a push from box a to box b. */
export function between(a: Box, b: Box, k: number) {
  const Z = b.w / a.w,
    tx = b.x + b.w / 2 - Z * (a.x + a.w / 2),
    ty = b.y + b.h / 2 - Z * (a.y + a.h / 2),
    z = Math.pow(Z, k),
    q = z / Z,
    g = Math.abs(Z - 1) < 0.01 ? k : (1 - z) / (1 - Z);
  return { from: { s: z, x: tx * g, y: ty * g }, to: { s: q, x: tx * g - q * tx, y: ty * g - q * ty } };
}

export class Stage {
  view: View = measure();
  readonly el: HTMLElement;
  private veil: HTMLElement;
  private shade: HTMLElement;
  private frame: HTMLElement;
  private scenes = new Map<string, HTMLElement>();
  private films = new Map<string, HTMLVideoElement>();
  private skipNow: (() => void) | undefined;
  /** The room asked for last, and how many have been asked for. A slow picture may not push aside a newer one. */
  private aim: Scene | undefined;
  private asks = 0;
  current: Scene | undefined;
  onlayout: (v: View) => void = () => {};
  /** Called once for each new room picture, to hang things on its walls. */
  dress: (name: Scene, el: HTMLElement) => void = () => {};

  constructor(root: HTMLElement) {
    this.el = root.querySelector('.stage')!;
    this.veil = root.querySelector('.veil')!;
    this.shade = root.querySelector('.shade')!;
    this.frame = root;
    this.layout();
    addEventListener('resize', () => this.layout());
  }
  private layout(): void {
    const before = this.view.shape;
    this.view = measure();
    const v = this.view,
      s = this.el.style;
    s.width = `${v.w}px`;
    s.height = `${v.h}px`;
    s.transform = `translate(${v.x}px,${v.y}px) scale(${v.scale})`;
    const r = document.documentElement.style;
    r.setProperty('--s', String(v.scale));
    r.setProperty('--ox', `${v.x}px`);
    r.setProperty('--oy', `${v.y}px`);
    document.documentElement.dataset.shape = v.shape;
    if (before !== v.shape && this.aim) void this.show(this.aim).then(() => this.onlayout(this.view));
    this.onlayout(v);
  }

  /** The element for one room at the current window shape. It loads its picture the first time. */
  scene(name: Scene): HTMLElement {
    const file = PICTURES[name][this.view.shape] ?? PICTURES[name].landscape!,
      key = `${name}/${this.view.shape}`;
    let el = this.scenes.get(key);
    if (el) return el;
    el = document.createElement('div');
    el.className = 'scene';
    el.dataset.scene = name;
    const img = this.picture(file);
    el.append(img);
    this.el.append(el);
    this.scenes.set(key, el);
    this.dress(name, el);
    return el;
  }
  private picture(file: string): HTMLImageElement {
    const i = new Image();
    i.alt = '';
    // it is always decoded before it is shown, and has to appear together with the words
    i.decoding = 'sync';
    i.draggable = false;
    i.src = address(`img/${file}.webp`);
    return i;
  }
  async ready(name: Scene): Promise<void> {
    const i = this.scene(name).querySelector('img')!;
    try {
      await i.decode();
    } catch {
      /* the dark room shows instead */
    }
  }
  /** Fetch the lit versions once the page is idle. Phones have no pointer, so they skip them. */
  warm(name: Scene): void {
    const el = this.scene(name);
    if (this.view.shape === 'portrait' || el.dataset.warm) return;
    el.dataset.warm = '1';
    for (const l of LIGHTS[name] ?? []) {
      const i = this.picture(`${name}-${l}`);
      i.className = 'lit';
      i.dataset.light = l;
      el.append(i);
    }
  }
  /** Let the room behind go out of focus. 0 is sharp, 1 is soft. */
  blur(name: Scene, k: number): void {
    if (!SOFT.includes(name)) return;
    const el = this.scene(name);
    let i = el.querySelector<HTMLImageElement>('.soft');
    if (!i) {
      if (!k) return;
      i = this.picture(`${PICTURES[name][this.view.shape]}-soft`);
      i.className = 'soft';
      el.append(i);
    }
    i.style.opacity = String(k);
  }
  light(name: Scene, which: string): void {
    this.scene(name)
      .querySelectorAll<HTMLElement>('.lit')
      .forEach((l) => l.classList.toggle('on', l.dataset.light === which));
  }

  async show(name: Scene): Promise<void> {
    const mine = ++this.asks;
    this.aim = name;
    await Promise.race([this.ready(name), wait(2500)]);
    // somebody has moved on while this picture was loading
    if (mine !== this.asks) return;
    const el = this.scene(name);
    // the newest room always lies on top
    if (!el.classList.contains('on')) this.el.append(el);
    this.scenes.forEach((s) => {
      s.classList.toggle('on', s === el);
      s.style.transform = '';
      s.style.opacity = '';
    });
    this.frame.classList.add('up');
    this.current = name;
    await painted();
  }
  /** While the camera moves, the pictures get layers of their own. At rest they are part of the page again. */
  moving(on: boolean): void {
    this.el.classList.toggle('moving', on);
  }
  /** Lights down, change room, lights up. */
  async dim(name: Scene, meanwhile: () => void = () => {}): Promise<void> {
    if (!calm()) {
      this.veil.classList.add('on');
      await wait(330);
    }
    await this.show(name);
    meanwhile();
    this.veil.classList.remove('on');
    if (!calm()) await wait(120);
  }
  tone(kind: '' | 'side' | 'low' | 'high' | 'screen' | 'corner' | 'chat'): void {
    this.shade.dataset.kind = kind;
  }

  // ---- films
  private filmKey(from: string, to: string): { key: string; file: string } | undefined {
    for (const [a, b, back] of [
      [from, to, ''],
      [to, from, '-back'],
    ] as const) {
      const k = `${a}-${b}`;
      if (FILMS[k]?.includes(this.view.shape))
        return {
          key: `${k}${back}/${this.view.shape}`,
          file: `${k}${back}${this.view.shape === 'portrait' ? '-p' : ''}`,
        };
    }
    return undefined;
  }
  prepare(from: string, to: string): void {
    if (calm()) return;
    const f = this.filmKey(from, to);
    if (!f || this.films.has(f.key)) return;
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.className = 'film';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.disablePictureInPicture = true;
    v.src = address(`video/${f.file}.mp4`);
    this.el.append(v);
    this.films.set(f.key, v);
    v.load();
  }
  skip(): void {
    this.skipNow?.();
  }
  /** Play the walk between two places. Resolves to false if there is no film to play. */
  async film(
    from: string,
    to: string,
    end: () => void | Promise<void>,
    eachFrame: (frame: number) => void = () => {},
  ): Promise<boolean> {
    if (calm()) return false;
    const f = this.filmKey(from, to);
    if (!f) return false;
    this.prepare(from, to);
    const v = this.films.get(f.key)!;
    if (v.readyState < 3)
      await Promise.race([new Promise((ok) => v.addEventListener('canplay', ok, { once: true })), wait(700)]);
    if (v.readyState < 2) return false;
    v.currentTime = 0;
    try {
      await v.play();
    } catch {
      return false;
    }
    let done = false,
      raf = 0;
    const watch = () => {
      if (done) return;
      eachFrame(v.currentTime * 24);
      raf = requestAnimationFrame(watch);
    };
    v.classList.add('on');
    watch();
    await Promise.race([
      new Promise<void>((ok) => {
        v.addEventListener('ended', () => ok(), { once: true });
        this.skipNow = ok;
      }),
      wait((v.duration || 3) * 1000 + 900),
    ]);
    done = true;
    cancelAnimationFrame(raf);
    this.skipNow = undefined;
    v.pause();
    // the last frame stays until the room behind it is there
    await end();
    v.classList.remove('on');
    await wait(160);
    return true;
  }
  /** A straight push in from one picture to a closer one, matched so the same object stays in place. */
  async push(
    from: Scene,
    to: Scene | undefined,
    a: Box,
    b: Box,
    ms = 900,
    each: (k: number) => void = () => {},
  ): Promise<void> {
    const A = this.scene(from),
      B = to ? this.scene(to) : undefined;
    if (to) await Promise.race([this.ready(to), wait(1500)]);
    if (calm()) {
      if (to) await this.show(to);
      each(1);
      return;
    }
    this.moving(true);
    if (B) {
      B.classList.add('on');
      B.style.opacity = '0';
      B.classList.add('coming');
      this.el.append(B);
    }
    await new Promise<void>((ok) => {
      let t0 = 0,
        skip = false;
      this.skipNow = () => {
        skip = true;
      };
      const tick = (now: number) => {
        t0 ||= now;
        const p = skip ? 1 : Math.min(1, (now - t0) / ms),
          k = smooth(p),
          { from: f, to: t } = between(a, b, k);
        A.style.transform = `translate(${f.x}px,${f.y}px) scale(${f.s})`;
        if (B) {
          B.style.transform = `translate(${t.x}px,${t.y}px) scale(${t.s})`;
          B.style.opacity = String(step(0.3, 0.75, p));
        }
        each(k);
        if (p < 1) requestAnimationFrame(tick);
        else ok();
      };
      requestAnimationFrame(tick);
    });
    this.skipNow = undefined;
    if (to) await this.show(to);
    B?.classList.remove('coming');
    this.moving(false);
  }
  /** The view after a push stays where it is until this is called. */
  hold(name: Scene, a: Box, b: Box, k: number): void {
    const Z = Math.pow(b.w / a.w, k),
      full = b.w / a.w,
      g = Math.abs(full - 1) < 0.01 ? k : (1 - Z) / (1 - full);
    this.scene(name).style.transform =
      `translate(${(b.x + b.w / 2 - full * (a.x + a.w / 2)) * g}px,${(b.y + b.h / 2 - full * (a.y + a.h / 2)) * g}px) scale(${Z})`;
  }

  /** Page units to screen pixels. */
  toScreen(b: Box): Box {
    const { x, y, scale: s } = this.view;
    return { x: b.x * s + x, y: b.y * s + y, w: b.w * s, h: b.h * s };
  }
  get place(): (typeof geo)[Shape] {
    return geo[this.view.shape];
  }
  box(b: number[]): Box {
    return toBox(b);
  }
}
