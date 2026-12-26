import './style.css';
import { Hologram } from './scene/hologram.ts';
import { file } from './scene/files.ts';
import { geo, toBox, type Box } from './scene/layout.ts';
import { between, calm, Stage, type Scene } from './scene/stage.ts';
import { certificates } from './content/education.ts';
import { projects } from './content/projects.ts';
import type { ProjectId } from './content/types.ts';
import { posts } from './content/posts.ts';
import { Slides } from './scene/slides.ts';
import { Jagi } from './scene/jagi.ts';
import { Panel } from './chat/panel.ts';
import { follow } from './content/jagi/lines.ts';

type Place =
  | 'home'
  | 'robot'
  | 'about'
  | 'experience'
  | 'education'
  | 'skills'
  | 'contact'
  | 'projects'
  | 'blog'
  | 'post'
  | 'ask'
  | ProjectId;
/** The same thing for every project in content/projects.ts. */
const each = <T>(f: (p: (typeof projects)[number]) => T) =>
  Object.fromEntries(projects.map((p) => [p.id, f(p)])) as Record<ProjectId, T>;
const inHall = (id: ProjectId, title: string) =>
  ({ scene: `tower-${id}`, menu: 'projects', up: 'projects', title }) as const;
/** Which picture stands behind each place, the menu item it belongs to, and where "back" goes. */
const PLACES: Record<Place, { scene: Scene; menu: string; up: Place; title: string }> = {
  home: { scene: 'home', menu: 'home', up: 'home', title: 'Mohammed Annan, software engineer' },
  robot: { scene: 'home', menu: 'home', up: 'home', title: 'Zeekark' },
  about: { scene: 'about', menu: 'about', up: 'home', title: 'About me' },
  experience: { scene: 'about', menu: 'about', up: 'about', title: 'Experience' },
  education: { scene: 'shelf', menu: 'about', up: 'about', title: 'Education' },
  skills: { scene: 'drawers', menu: 'about', up: 'about', title: 'Skills' },
  contact: { scene: 'desk', menu: 'contact', up: 'about', title: 'Contact' },
  projects: { scene: 'projects', menu: 'projects', up: 'home', title: 'Projects' },
  ...each((p) => inHall(p.id, p.title)),
  blog: { scene: 'blog', menu: 'blog', up: 'home', title: 'Blog' },
  post: { scene: 'screen', menu: 'blog', up: 'blog', title: 'Blog' },
  // JAGI can be called in two rooms, so this one changes
  ask: { scene: 'home', menu: 'home', up: 'home', title: 'Ask JAGI' },
};
const isPlace = (s: string): s is Place => s in PLACES;
const isProject = (p: Place | undefined): p is ProjectId => projects.some((q) => q.id === p);
const $ = <T extends HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!;
const $$ = <T extends HTMLElement>(q: string, from: ParentNode = document) => [...from.querySelectorAll<T>(q)];
const root = document.documentElement,
  wait = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
const touch = matchMedia('(hover: none)');

const stage = new Stage($('.view'));
const canvas = $<HTMLCanvasElement>('.dust');
let holo: Hologram | undefined,
  here: Place | undefined,
  busy = false,
  wanted: Place | undefined;

// ---------------------------------------------------------------- JAGI
let jagi: Jagi | undefined;
type JagisRoom = 'home' | 'projects';
const inJagisRoom = (p: Place | undefined): p is JagisRoom => p === 'home' || p === 'projects';
const caller = document.createElement('a');
caller.className = 'jagi-spot';
caller.href = '#ask';
caller.hidden = true;
caller.innerHTML = '<span>Ask me about Annan</span>';
caller.setAttribute('aria-label', 'Ask JAGI, the robot, about Annan');
caller.addEventListener('pointerenter', (e) => {
  if (e.pointerType !== 'touch') jagi?.notice(true);
});
caller.addEventListener('pointerleave', () => jagi?.notice(false));
caller.addEventListener('focus', () => jagi?.notice(true));
caller.addEventListener('blur', () => jagi?.notice(false));
const panel = new Panel($('#ask'), {
  think: (on) => jagi?.think(on),
  speak: (kind, s) => jagi?.speak(kind, s),
  read: (on) => jagi?.read(on),
  lead: () => {
    if (here !== 'ask' || busy) return;
    leading = true;
    location.hash = 'contact';
  },
  say: (t) => {
    $('.said').textContent = t;
  },
});
let leading = false;
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch') jagi?.look({ x: e.clientX, y: e.clientY });
});
/** Where JAGI stands in the close-up: beside the words on a wide screen, above them on a phone. */
function closeUp(room: JagisRoom): { a: Box; b: Box } {
  const v = stage.view,
    a = jagi ? jagi.talkBox(room) : { x: v.w / 2 - 50, y: v.h / 2, w: 100, h: 140 },
    tall = v.shape === 'portrait',
    top = (tall ? 58 : v.vh * 0.17) / v.scale - v.y / v.scale,
    h = tall ? Math.min(250, (Math.max(246, v.vh * 0.33) - 76) / v.scale) : Math.min(640, (v.vh * 0.72) / v.scale),
    w = (h * a.w) / a.h,
    cx = ((tall ? v.vw / 2 : v.vw * 0.76) - v.x) / v.scale;
  return { a, b: { x: cx - w / 2, y: top, w, h } };
}
/** The camera moves in on JAGI, or back out. While it is still on its way, `chase` 1 keeps it in the picture. */
function lean(room: JagisRoom, k: number, chase = 0): void {
  const { a, b } = closeUp(room);
  if (jagi && chase) {
    const now = jagi.box();
    a.x += (now.x + now.w / 2 - a.x - a.w / 2) * chase;
    a.y += (now.y + now.h - a.y - a.h) * chase;
  }
  stage.hold(room, a, b, k);
  stage.blur(room, k * k);
  if (jagi) jagi.zoom = between(a, b, k).from;
}
async function glide(room: JagisRoom, from: number, to: number, ms: number, coming?: Promise<void>): Promise<void> {
  if (calm()) return lean(room, to);
  let arrived = !coming,
    settled = coming ? 1 : 0;
  void coming?.then(() => {
    arrived = true;
  });
  stage.moving(true);
  await new Promise<void>((ok) => {
    let t0 = 0,
      last = 0;
    const tick = (now: number) => {
      t0 ||= last ||= now;
      const p = Math.min(1, (now - t0) / ms),
        e = p * p * p * (p * (6 * p - 15) + 10);
      if (arrived) settled = Math.max(0, settled - (now - last) / 420);
      last = now;
      lean(room, from + (to - from) * e, settled * settled * (3 - 2 * settled));
      if (p < 1 || settled > 0) requestAnimationFrame(tick);
      else ok();
    };
    requestAnimationFrame(tick);
  });
  stage.moving(false);
}
/** Which way the About door is from where JAGI talks. The film starts from there. */
const DOOR = { landscape: 1.549, portrait: 2.143 };
/** "Follow me": out of the close-up, through the door and up to the letter. */
async function lead(room: JagisRoom): Promise<void> {
  panel.tell(follow);
  jagi?.speak('go', 0.7);
  await wait(calm() ? 0 : 650);
  words(undefined);
  if (calm()) {
    jagi?.hide();
    return stage.dim('desk', () => {
      lean(room, 0);
      stage.tone('side');
    });
  }
  // the shade stays until the picture fills the window again
  cue(() => stage.tone(''), 480);
  if (room === 'home') {
    jagi?.away(DOOR[stage.view.shape]);
    stage.light('home', 'about');
  } else jagi?.off();
  await glide(room, 1, 0, 950);
  if (room !== 'home') {
    await wait(250);
    veil.classList.add('on');
    await wait(330);
    jagi?.hide();
    await stage.show('home');
  }
  const film = stage.film(
    'home',
    'lead',
    () => stage.show('desk'),
    (frame) => {
      veil.classList.remove('on');
      // the live JAGI stays until the one in the film is on the screen
      if (frame > 2) jagi?.hide();
    },
  );
  const played = await film;
  veil.classList.remove('on');
  if (!played) {
    await stage.dim('desk', () => jagi?.hide());
  }
  stage.tone('side');
}

// ---------------------------------------------------------------- the robot's slides
const slides = new Slides();
stage.dress = (name, el) => {
  if (name === 'blog' || name === 'screen') slides.hang(el, stage.place[name], name === 'blog' ? 760 : 1240);
};
/** Slide 0 is the title, 1 to 7 are the articles. */
function slide(n: number, way: 1 | -1 = 1, still = false): void {
  slides.show(n, way, still || calm());
  $$('[data-tale]').forEach((c) => c.classList.toggle('on', Number(c.dataset.tale) === n));
  $$('[data-post]').forEach((c) => c.classList.toggle('on', Number(c.dataset.post) === n));
}
/** Between the table and the screen, either way. */
async function approach(closer: boolean): Promise<void> {
  const f = framing('post'),
    [a, b] = closer ? [f.a, f.b] : [f.b, f.a],
    [from, to] = closer ? (['blog', 'screen'] as const) : (['screen', 'blog'] as const),
    g = stage.place,
    wall = slides.fly(stage.el, 1240);
  const at = (q: number[][], t: { s: number; x: number; y: number }) =>
    q.map((c) => [c[0]! * t.s + t.x, c[1]! * t.s + t.y]);
  await stage.push(from, to, a, b, closer ? 1000 : 820, (k) => {
    if (calm()) return;
    const m = between(a, b, k),
      p = at(g[from], m.from),
      q = at(g[to], m.to);
    wall.to(p.map((c, i) => [c[0]! + (q[i]![0]! - c[0]!) * k, c[1]! + (q[i]![1]! - c[1]!) * k]));
  });
  wall.land();
}
function turn(way: 1 | -1): void {
  if (here !== 'blog') return;
  const n = posts.length + 1,
    to = (slides.n + way + n) % n;
  slide(to, way);
  $('.said').textContent = to ? `${posts[to - 1]!.title}, ${to} of ${posts.length}` : 'Blog';
}
$$('.turn').forEach((b) => b.addEventListener('click', () => turn(Number(b.dataset.turn) as 1 | -1)));
$('.wall').addEventListener('click', () => {
  if (slides.n) location.hash = `article-${slides.n}`;
  else turn(1);
});
/** The arrows stand on either side of the screen. On a phone they sit under it, which the style sheet does. */
function arrows(): void {
  const wide = stage.view.shape === 'landscape',
    q = stage.place.blog,
    at = (a: number[], b: number[], dx: number) => {
      const p = stage.toScreen({ x: (a[0]! + b[0]!) / 2 + dx, y: (a[1]! + b[1]!) / 2, w: 0, h: 0 });
      return { left: `${p.x}px`, top: `${p.y}px` };
    },
    none = { left: '', top: '' },
    xs = q.map((c) => c[0]!),
    ys = q.map((c) => c[1]!),
    wall = stage.toScreen({
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    });
  Object.assign($('.wall').style, {
    left: `${wall.x}px`,
    top: `${wall.y}px`,
    width: `${wall.w}px`,
    height: `${wall.h}px`,
  });
  Object.assign($('.turn-back').style, wide ? at(q[0]!, q[3]!, -62) : none);
  Object.assign($('.turn-on').style, wide ? at(q[1]!, q[2]!, 62) : none);
}

// ---------------------------------------------------------------- the portrait
const unit = () => (stage.view.shape === 'portrait' ? 0.5 : 1); // how large the portrait stands in each picture
function seat(): void {
  const v = stage.view,
    d = Math.min(2, devicePixelRatio || 1),
    [px, py] = geo[v.shape].home.plate as [number, number];
  const w = Math.round(v.vw * d),
    h = Math.round(v.vh * d);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  holo?.place((px * v.scale + v.x) * d, ((py + 3) * v.scale + v.y) * d, unit() * v.scale * d);
  $('.beam').style.cssText = `left:${px}px;top:${py}px;--u:${unit()}`;
  const u = unit();
  $('.portrait').style.cssText = `left:${px - 172.2 * u}px;top:${py + 3 - 662.14 * u}px;width:${344 * u}px`;
}
/** The dust follows the room as you walk past it. */
function passing(frame: number): void {
  const list = stage.place.passing as number[][],
    v = stage.view,
    d = Math.min(2, devicePixelRatio || 1),
    i = Math.min(list.length - 1.001, Math.max(0, frame)),
    a = list[Math.floor(i)]!,
    b = list[Math.floor(i) + 1]!,
    f = i % 1,
    m = (n: number) => a[n]! + (b[n]! - a[n]!) * f,
    k = m(0);
  holo?.drift(
    (m(1) * v.scale + v.x * (1 - k)) * d,
    (m(2) * v.scale + v.y * (1 - k)) * d,
    k,
    1 - Math.min(1, Math.max(0, (frame - 6) / 20)),
  );
}
const dust = (z: number, x: number, y: number, fade: number) => {
  const v = stage.view,
    d = Math.min(2, devicePixelRatio || 1);
  holo?.drift((x * v.scale + v.x * (1 - z)) * d, (y * v.scale + v.y * (1 - z)) * d, z, fade);
};
async function arrive(until: Promise<unknown>): Promise<void> {
  root.classList.add('lit-plate');
  if (!holo) {
    $('.portrait').classList.add('on');
    return;
  }
  if (calm()) {
    await holo.still();
    return;
  }
  await holo.arrive(until);
}
function depart(): void {
  root.classList.remove('lit-plate');
  $('.portrait').classList.remove('on');
  if (calm()) holo?.clear();
  else holo?.leave();
}

// ---------------------------------------------------------------- words, lights and hot spots
let capTimer = 0;
function point(place: 'home' | 'about' | 'projects', which: string): void {
  clearTimeout(capTimer);
  capTimer = window.setTimeout(
    () => {
      if (here !== place) return;
      $$('.cap', $(`#${place}`)).forEach((c) => c.classList.toggle('on', c.dataset.cap === which));
      stage.light(PLACES[place].scene, which);
      if (place === 'home') {
        if (which) holo?.look(true);
        else
          window.setTimeout(() => {
            if (!$('#home .cap.on').dataset.cap) holo?.look(false);
          }, 2600);
      }
    },
    which ? 40 : 160,
  );
}
/** Real links laid over the pictures, so the keyboard and screen readers get the same doors. */
function hotspots(): void {
  root.style.setProperty('--lift', `${lift()}px`);
  $$('.spot').forEach((s) => s.remove());
  const g = stage.place,
    h = g.home,
    a = g.about,
    pad = (b: Box, p: number): Box => ({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }),
    join = (list: Box[]): Box => {
      const x = Math.min(...list.map((b) => b.x)),
        y = Math.min(...list.map((b) => b.y));
      return { x, y, w: Math.max(...list.map((b) => b.x + b.w)) - x, h: Math.max(...list.map((b) => b.y + b.h)) - y };
    };
  const add = (place: Place, to: string, label: string, b: Box, light = to) => {
    const e = document.createElement('a');
    e.className = 'spot';
    e.href = `#${to}`;
    e.setAttribute('aria-label', label);
    e.dataset.of = place;
    Object.assign(e.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    if (place === 'home' || place === 'about' || place === 'projects') {
      const on = () => point(place, light),
        off = () => point(place, '');
      e.addEventListener('pointerenter', (ev) => {
        if (ev.pointerType !== 'touch') on();
      });
      e.addEventListener('pointerleave', off);
      e.addEventListener('focus', on);
      e.addEventListener('blur', off);
    }
    layer.append(e);
    return e;
  };
  const layer = $('.spots'),
    frames = Object.values(a.certs).map(toBox),
    portrait = stage.view.shape === 'portrait';
  add('home', 'projects', 'Projects: security research, web apps and small tools', toBox(h.doors.projects));
  add('home', 'about', 'About me: my experience, education, skills and contact details', toBox(h.doors.about));
  add('home', 'blog', 'Blog: research and notes', toBox(h.doors.blog));
  add('home', 'robot', 'Zeekark, my robot', toBox(h.robot));
  add('about', 'education', 'Education: certificates on the shelves', pad(join(frames), portrait ? 10 : 18));
  add('about', 'skills', 'Skills: the drawers', pad(toBox(a.drawers), portrait ? 0 : 6));
  add('about', 'experience', 'Experience: the monitor', pad(toBox(a.monitor), 4));
  add('about', 'contact', 'Contact: the letter on the desk', pad(toBox(a.letter), portrait ? 14 : 18));
  for (const p of projects) add('projects', p.id, `${p.title}: ${p.line}`, toBox(g.hall.towers[p.id]));
  const lay = (e: HTMLElement, b?: Box) => {
    const q = b && stage.toScreen(b);
    Object.assign(e.style, {
      left: q ? `${q.x}px` : '',
      top: q ? `${q.y}px` : '',
      width: q ? `${q.w}px` : '',
      height: q ? `${q.h}px` : '',
    });
  };
  $$('.frame').forEach((f) => lay(f, portrait ? undefined : pad(shelfBox(f.dataset.cert!), 14)));
  $$('.drawer').forEach((f, i) => lay(f, portrait ? undefined : toBox(geo.landscape.drawers[i]!)));
  arrows();
  spotsFor(here);
}
/** The top row of frames needs a little more room under the menu than the picture leaves. */
const lift = () => Math.max(0, Math.min(34, -stage.view.y / stage.view.scale));
const shelfBox = (id: string): Box => {
  const b = toBox(geo.landscape.shelf[id as keyof typeof geo.landscape.shelf]);
  return { ...b, y: b.y + lift() };
};
const spotsFor = (p: Place | undefined) =>
  $$('.spot').forEach((s) => {
    s.hidden = s.dataset.of !== p;
  });

// ---------------------------------------------------------------- drawers, roles, certificates
function drawer(i: number): void {
  $$('.drawer').forEach((b) => {
    const on = Number(b.dataset.drawer) === i && b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(on));
    b.closest('li')!.classList.toggle('on', on);
  });
}
$$('.drawer').forEach((b) => b.addEventListener('click', () => drawer(Number(b.dataset.drawer))));
$$('.role button').forEach((b) =>
  b.addEventListener('click', () => {
    const li = b.closest('li')!,
      wide = stage.view.shape === 'landscape',
      open = wide || !li.classList.contains('on');
    $$('.role').forEach((r) => {
      const on = r === li && open;
      r.classList.toggle('on', on);
      $('button', r).setAttribute('aria-expanded', String(on));
    });
    if (!wide && open) li.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }),
);
const viewer = $<HTMLDialogElement>('.viewer');
function read(id: string): void {
  const c = certificates.find((q) => q.id === id)!;
  const img = $<HTMLImageElement>('img', viewer);
  img.src = file(`img/cert-${id}.webp`);
  img.alt = `Certificate: ${c.title}`;
  $('h2', viewer).textContent = c.title;
  $('p', viewer).textContent = `${c.issuer}, ${c.when}${c.note ? `. ${c.note}.` : ''}`;
  viewer.dataset.wide = String(id === 'dl');
  viewer.showModal();
}
viewer.addEventListener('click', (e) => {
  if (e.target === viewer) viewer.close();
});
$$('.frame').forEach((b) => b.addEventListener('click', () => read(b.dataset.cert!)));

// ---------------------------------------------------------------- moving between places
const CLOSE: Box = { x: 0, y: 0, w: 1, h: 1 };
/** How the camera frames a thing when it moves in without a film. */
function framing(p: Place): { a: Box; b: Box; to?: Scene } {
  const g = stage.place,
    v = stage.view,
    mid = (bw: number, a: Box, cx = v.w / 2, cy = v.h / 2): Box => {
      const h_ = (bw * a.h) / a.w;
      return { x: cx - bw / 2, y: cy - h_ / 2, w: bw, h: h_ };
    },
    portrait = v.shape === 'portrait';
  if (p === 'robot') {
    const a = toBox(g.home.robot);
    return { a, b: portrait ? mid(a.w * 1.2, a, 280, 232) : mid(a.w * 1.42, a, 1330, 560) };
  }
  if (p === 'experience') {
    const a = toBox(g.about.monitor);
    return { a, b: mid(v.w * 1.5, a) };
  }
  if (p === 'contact') {
    const a = toBox(g.about.letter);
    return { a, b: toBox(g.desk.letter), to: 'desk' };
  }
  if (p === 'skills') {
    const a = toBox(g.about.drawers);
    if (portrait) return { a, b: mid(a.w * 1.5, a, 280, 380) };
    const d = geo.landscape.drawers,
      f = d[0]!,
      l = d[11]!;
    return { a, b: { x: f[0]!, y: f[1]!, w: l[0]! + l[2]! - f[0]!, h: l[1]! + l[3]! - f[1]! }, to: 'drawers' };
  }
  if (p === 'education') {
    const c = g.about.certs,
      a: Box = {
        x: c.ncsc[0]!,
        y: c.bsc[1]!,
        w: c.amb[0]! + c.amb[2]! - c.ncsc[0]!,
        h: c.ncsc[1]! + c.ncsc[3]! - c.bsc[1]!,
      };
    if (portrait) return { a, b: mid(a.w * 1.5, a, 280, 400) };
    const top = shelfBox('bsc');
    const first = shelfBox('ncsc');
    const last = shelfBox('amb');
    return {
      a,
      b: { x: first.x, y: top.y, w: last.x + last.w - first.x, h: first.y + first.h - top.y },
      to: 'shelf',
    };
  }
  if (p === 'post') {
    const round = (q: number[][]): Box => {
      const x = Math.min(...q.map((c) => c[0]!)),
        y = Math.min(...q.map((c) => c[1]!));
      return { x, y, w: Math.max(...q.map((c) => c[0]!)) - x, h: Math.max(...q.map((c) => c[1]!)) - y };
    };
    return { a: round(g.blog), b: round(g.screen), to: 'screen' };
  }
  if (isProject(p)) return { a: toBox(g.hall.towers[p]), b: toBox(g.hall.open[p]), to: PLACES[p].scene };
  if (p === 'projects' || p === 'blog' || p === 'about') {
    const a = toBox(g.home.doors[p]);
    return { a, b: mid(v.w * 0.8, a) };
  }
  return { a: CLOSE, b: CLOSE };
}
const inRoom = (p: Place | undefined) => p === 'experience' || p === 'education' || p === 'skills' || p === 'contact';
const words = (p: Place | undefined) => {
  root.dataset.place = p ?? '';
  root.toggleAttribute('data-tower', isProject(p));
  $$('.place').forEach((s) => s.classList.toggle('on', s.dataset.place === p));
  $$('.cap[data-cap]').forEach((c) => c.classList.toggle('on', !c.dataset.cap));
  spotsFor(p);
};
const TONE: Record<Place, '' | 'side' | 'low' | 'high' | 'screen' | 'corner' | 'chat'> = {
  home: 'high',
  robot: 'side',
  about: 'low',
  experience: 'screen',
  education: '',
  skills: 'low',
  contact: 'side',
  projects: 'corner',
  ...each(() => 'side' as const),
  blog: 'corner',
  post: 'screen',
  ask: 'chat',
};
const veil = $('.veil');
/** Something that happens part of the way through a walk. If the walk is cut short, it must not happen later. */
const cues = new Set<number>();
const cue = (f: () => void, ms: number) => cues.add(window.setTimeout(f, ms));
function cut(): void {
  cues.forEach(clearTimeout);
  cues.clear();
}

async function travel(to: Place): Promise<void> {
  const from = here!;
  // called from a room without JAGI: it waits in the reception
  if (to === 'ask' && !inJagisRoom(from)) Object.assign(PLACES.ask, { scene: 'home', menu: 'home', up: 'home' });
  const S = PLACES[to].scene;
  if (from === 'ask' && to === 'contact' && leading) {
    leading = false;
    return lead(PLACES.ask.up as JagisRoom);
  }
  words(undefined);
  here = undefined;
  // ---- to JAGI and back
  if (to === 'ask' && inJagisRoom(from)) {
    Object.assign(PLACES.ask, { scene: from, menu: from, up: from });
    stage.light(from, '');
    if (from === 'home') depart();
    stage.tone('chat');
    stage.prepare('home', 'lead');
    void stage.ready('desk');
    await glide(from, 0, 1, 1350, jagi?.come());
    holo?.clear();
    return;
  }
  if (from === 'ask') {
    const room = PLACES.ask.up as JagisRoom;
    if (to === room) {
      cue(() => stage.tone(TONE[to]), calm() ? 0 : 430);
      jagi?.enter(room);
      await glide(room, 1, 0, 900);
      stage.tone(TONE[to]);
      if (to === 'home') void arrive(Promise.resolve());
      return;
    }
    jagi?.leave();
    await stage.dim(PLACES[to].scene, () => {
      jagi?.hide();
      lean(room, 0);
      stage.tone(TONE[to]);
      settle(to);
    });
    if (to === 'home') void arrive(Promise.resolve());
    return;
  }
  jagi?.leave();
  // ---- out of a close-up first
  if (
    (inRoom(from) && to === 'about') ||
    (from === 'robot' && to === 'home') ||
    (isProject(from) && to === 'projects') ||
    (from === 'post' && to === 'blog')
  ) {
    const f = framing(from),
      base: Scene = PLACES[to].scene;
    if (base !== 'home') stage.light(base, from);
    stage.tone(TONE[to]);
    if (from === 'post') await approach(false);
    else if (f.to) await stage.push(f.to, base, f.b, f.a, 780);
    else await back(base, f.a, f.b, 780);
    await stage.show(base);
    stage.light(base, '');
    if (to === 'home') void arrive(Promise.resolve());
    return;
  }
  // ---- leaving the reception
  if (from === 'home') {
    stage.light('home', to === 'contact' || inRoom(to) ? '' : to);
    depart();
    if (to === 'about') {
      stage.prepare('home', 'about');
      await wait(calm() ? 0 : 620);
      stage.tone('low');
      if (await stage.film('home', 'about', () => stage.show('about'), passing)) return;
    }
    if (to === 'about' || to === 'projects' || to === 'blog' || to === 'robot') {
      if (to !== 'about') await wait(calm() ? 0 : 560);
      const f = framing(to),
        Z = f.b.w / f.a.w,
        T = [f.b.x + f.b.w / 2 - Z * (f.a.x + f.a.w / 2), f.b.y + f.b.h / 2 - Z * (f.a.y + f.a.h / 2)];
      stage.tone(TONE[to]);
      if (to !== 'robot' && !calm()) cue(() => veil.classList.add('on'), 560);
      await stage.push('home', undefined, f.a, f.b, to === 'robot' ? 1000 : 950, (k) => {
        const z = Math.pow(Z, k),
          g = (1 - z) / (1 - Z);
        dust(z, T[0]! * g, T[1]! * g, 1 - Math.min(1, k * 2.2));
      });
      if (to === 'blog') {
        const walked = await stage.film(
          'home',
          'blog',
          () => {
            stage.light('home', '');
            return stage.show('blog');
          },
          () => veil.classList.remove('on'),
        );
        if (walked) {
          holo?.clear();
          return;
        }
      }
      cut();
      if (to !== 'robot') {
        await stage.show(S);
        stage.light('home', '');
        veil.classList.remove('on');
      }
      holo?.clear();
      return;
    }
  }
  // ---- back out through a door
  if (from === 'about' && to === 'home') {
    stage.light('about', '');
    stage.warm('home');
    stage.tone('high');
    if (
      await stage.film('about', 'home', () => {
        stage.light('home', 'about');
        return stage.show('home');
      })
    ) {
      stage.light('home', '');
      void arrive(Promise.resolve());
      return;
    }
  }
  // ---- closer to something in my room
  if (from === 'about' && inRoom(to)) {
    const f = framing(to);
    stage.light('about', to);
    stage.tone(TONE[to] === 'screen' ? '' : TONE[to]);
    if (to === 'experience' && !calm()) cue(() => stage.tone('screen'), 470);
    await stage.push('about', f.to, f.a, f.b, 900);
    stage.tone(TONE[to]);
    return;
  }
  // ---- up to one of the towers
  if (from === 'projects' && isProject(to)) {
    const f = framing(to);
    stage.light('projects', to);
    stage.tone(TONE[to]);
    await stage.push('projects', f.to, f.a, f.b, 1000);
    return;
  }
  // ---- up to the screen in the conference room
  if (from === 'blog' && to === 'post') {
    stage.tone('');
    await approach(true);
    stage.tone('screen');
    return;
  }
  // ---- anywhere else: lights down, lights up
  if (from === 'home' || from === 'robot') depart();
  await stage.dim(S, () => {
    stage.tone(TONE[to]);
    holo?.clear();
    settle(to);
  });
  if (to === 'home') void arrive(Promise.resolve());
}
/** After a jump, put a close-up where its push would have ended. */
function settle(p: Place): void {
  if (p === 'ask') {
    const room = PLACES.ask.up as JagisRoom;
    jagi?.enter(room, true);
    return lean(room, 1);
  }
  const f = framing(p);
  if (f.b !== CLOSE && !f.to && (inRoom(p) || p === 'robot')) stage.hold(PLACES[p].scene, f.a, f.b, 1);
}
async function back(name: Scene, a: Box, b: Box, ms: number): Promise<void> {
  if (calm()) return;
  stage.moving(true);
  await new Promise<void>((ok) => {
    let t0 = 0;
    const tick = (now: number) => {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / ms),
        e = p * p * p * (p * (6 * p - 15) + 10);
      stage.hold(name, a, b, 1 - e);
      if (p < 1) requestAnimationFrame(tick);
      else ok();
    };
    requestAnimationFrame(tick);
  });
  stage.moving(false);
}

/** The article that the address asks for. */
let article = 1;
const heading = (p: Place) => $(p === 'post' ? `#t-article-${article}` : `#t-${p}`);
function named(): void {
  const p = here ?? 'home';
  document.title =
    p === 'home' ? PLACES.home.title : `${p === 'post' ? posts[article - 1]!.title : PLACES[p].title} | Mohammed Annan`;
  heading(p).focus({ preventScroll: true });
}

async function go(to: Place, first = false): Promise<void> {
  if (busy) {
    wanted = to;
    stage.skip();
    return;
  }
  if (to === here) return;
  busy = true;
  const moved = !first;
  if (to === 'post') slide(article, 1, here !== 'blog');
  if (to === 'blog' && here !== 'post') slide(0, 1, true);
  try {
    if (first) {
      await stage.show(PLACES[to].scene);
      stage.tone(TONE[to]);
      settle(to);
    } else await travel(to);
  } catch (e) {
    console.error(e);
    await stage.show(PLACES[to].scene);
  }
  // however the walk went, nothing of it stays behind
  cut();
  veil.classList.remove('on');
  stage.tone(TONE[to]);
  here = to;
  words(to);
  if (inJagisRoom(to)) jagi?.enter(to);
  if (to === 'ask') panel.greet();
  mark(to);
  if (moved) named();
  if (moved && to === 'ask') panel.focus();
  else if (to !== 'home')
    document.title = `${to === 'post' ? posts[article - 1]!.title : PLACES[to].title} | Mohammed Annan`;
  $(`#${to}`).scrollTop = 0;
  busy = false;
  later(to);
  const next = wanted;
  wanted = undefined;
  if (next && next !== here) void go(next);
}
function mark(p: Place): void {
  const m = PLACES[p].menu;
  $$('[data-nav]').forEach((a) =>
    a.dataset.nav === m ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
  );
  $$('[data-plan]').forEach((a) => a.classList.toggle('on', a.dataset.plan === (m === 'contact' ? 'about' : m)));
  $<HTMLAnchorElement>('[data-back]').href = `#${PLACES[p].up}`;
  $('[data-back]').textContent =
    PLACES[p].up === 'home' ? 'Back to Home' : isProject(p) ? 'All projects' : 'Back to the room';
}
/** Fetch what the visitor is likely to need next, once nothing else is going on. */
function later(p: Place): void {
  const idle = (f: () => void) =>
    'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300);
  idle(() => {
    if (p === 'home') {
      stage.warm('home');
      void stage.ready('about');
      stage.prepare('home', 'about');
      stage.prepare('home', 'blog');
    }
    if (p === 'projects') {
      stage.warm('projects');
      for (const q of projects) void stage.ready(`tower-${q.id}`);
    }
    if (p === 'blog') void stage.ready('screen');
    if (p === 'about') {
      stage.warm('about');
      void stage.ready('desk');
      if (stage.view.shape === 'landscape') {
        void stage.ready('drawers');
        void stage.ready('shelf');
      }
      stage.prepare('about', 'home');
    }
  });
}

const asked = (): Place => {
  const id = location.hash.slice(1),
    n = Number(/^article-(\d+)$/.exec(id)?.[1]);
  if (n >= 1 && n <= posts.length) {
    article = n;
    return 'post';
  }
  return isPlace(id) && id !== 'post' ? id : id === 'post' ? 'blog' : 'home';
};
addEventListener('hashchange', () => {
  const to = asked();
  if (to === 'post' && here === 'post' && !busy) {
    slide(article, 1, true);
    $('#post').scrollTop = 0;
    named();
  } else void go(to);
});
addEventListener('keydown', (e) => {
  if (here === 'blog' && !busy && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))
    turn(e.key === 'ArrowRight' ? 1 : -1);
  if (e.key !== 'Escape' || viewer.open) return;
  if (busy) stage.skip();
  else if (here && here !== 'home') location.hash = PLACES[here].up;
});
$('.view').addEventListener('click', () => {
  if (busy) stage.skip();
});
$('[data-skip]').addEventListener('click', (e) => {
  e.preventDefault();
  heading(here ?? 'home').focus();
});

// ---------------------------------------------------------------- touch the portrait
const over = (e: PointerEvent) => {
  const d = Math.min(2, devicePixelRatio || 1);
  return { x: e.clientX * d, y: e.clientY * d };
};
let dwell = 0,
  on = false;
addEventListener('pointermove', (e) => {
  if (!holo || here !== 'home' || e.pointerType === 'touch') return;
  const p = over(e),
    hit = holo.covers(p.x, p.y) && !(e.target as HTMLElement).closest('a,button');
  holo.point(p.x, p.y, hit);
  if (hit === on) return;
  on = hit;
  clearTimeout(dwell);
  if (hit) dwell = window.setTimeout(() => holo?.scatter(p.x, p.y), 130);
  else holo.release();
});
addEventListener('pointerleave', () => {
  on = false;
  clearTimeout(dwell);
  holo?.release();
});
addEventListener('pointerup', (e) => {
  if (!holo || here !== 'home' || e.pointerType !== 'touch') return;
  const p = over(e);
  if (holo.covers(p.x, p.y) && !(e.target as HTMLElement).closest('a,button')) {
    holo.scatter(p.x, p.y);
    window.setTimeout(() => holo?.release(), 500);
  }
});

// ---------------------------------------------------------------- opening the doors
canvas.addEventListener('webglcontextlost', () => {
  holo = undefined;
  if (here === 'home') $('.portrait').classList.add('on');
});
/** Fetch JAGI and let it into the room. Browsers without WebGL 2 get the same conversation, without the robot. */
async function wake(): Promise<void> {
  try {
    const g = new Jagi($<HTMLCanvasElement>('.jagi'), stage.view);
    await g.load();
    jagi = g;
    g.onmove = (b, saying) => {
      caller.hidden = !b || !inJagisRoom(here);
      if (!b || caller.hidden) return;
      Object.assign(caller.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
      caller.classList.toggle('on', saying);
      // keep the words on the screen when JAGI is near the edge
      const v = stage.view,
        x = (b.x + b.w / 2) * v.scale + v.x,
        half = 98;
      caller.style.setProperty('--nudge', `${Math.min(Math.max(x, half), v.vw - half) - x}px`);
    };
    if (inJagisRoom(here) && !busy) g.enter(here);
    if (here === 'ask') settle('ask');
  } catch (e) {
    console.warn('JAGI stays in the workshop: this browser cannot draw it.', e);
    root.classList.add('no-jagi');
    const a = document.createElement('a');
    a.className = 'ask-link link';
    a.href = '#ask';
    a.textContent = 'Ask about Annan';
    $('#read').append(a);
  }
}
// a phone's keyboard covers the bottom of the page, so the line you type on moves above it
visualViewport?.addEventListener('resize', () => {
  const gone = innerHeight - visualViewport!.height;
  root.style.setProperty('--keys', `${gone > 120 ? Math.round(gone - 58) : 0}px`);
});
async function open(): Promise<void> {
  stage.el.insertAdjacentHTML(
    'beforeend',
    '<i class="beam"></i><img class="portrait" alt=""><div class="spots"></div>',
  );
  $('.spots').append(caller);
  $<HTMLImageElement>('.portrait').src = file('face/front.webp');
  if (Hologram.supported())
    try {
      holo = new Hologram(canvas, touch.matches ? 1.5 : 1);
    } catch (e) {
      console.warn('Showing a still portrait instead.', e);
    }
  stage.onlayout = () => {
    seat();
    hotspots();
    jagi?.layout(stage.view);
    if (here) settle(here);
  };
  seat();
  hotspots();
  const to = asked();
  const room = stage.ready(PLACES[to].scene);
  if (holo) {
    try {
      await holo.load();
      void holo.loadRest();
    } catch {
      holo = undefined;
    }
  }
  if (to === 'home') void arrive(room);
  await room;
  // JAGI joins as soon as it is ready, and nothing waits for it unless someone came to talk
  const joined = wake();
  if (to === 'ask') await Promise.race([joined, wait(4000)]);
  await go(to, true);
  root.classList.add('open');
}
void open();
