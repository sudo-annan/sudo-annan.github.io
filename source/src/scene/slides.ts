/** What the robot projects: ordinary HTML, stretched onto the screen in the picture so its corners meet the wall. */
import { posts } from '../content/posts.ts';
import { file } from './files.ts';

type Corners = number[][];
const W = 1920,
  H = 1080,
  esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** The CSS matrix that sends a w by h rectangle to four corners, clockwise from the top left. */
export function pinned(w: number, h: number, q: Corners): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q as [number, number][] as [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  const dx1 = x1 - x2,
    dx2 = x3 - x2,
    dy1 = y1 - y2,
    dy2 = y3 - y2,
    sx = x0 - x1 + x2 - x3,
    sy = y0 - y1 + y2 - y3,
    det = dx1 * dy2 - dx2 * dy1,
    g = (sx * dy2 - dx2 * sy) / det,
    k = (dx1 * sy - sx * dy1) / det;
  const m = [
    [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w],
    [(x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h],
    [0, 0, 1, 0],
    [x0, y0, 0, 1],
  ];
  return `matrix3d(${m
    .flat()
    .map((n) => +n.toFixed(9))
    .join(',')})`;
}

const COUNT =
  ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][posts.length] ??
  String(posts.length);
const photo = (n: number) =>
  `background-image:url(${file(`img/post-${posts[n]!.picture}.webp`)});background-position:${posts[n]!.at}`;
/** Slide 0 is the title, 1 and up are the articles. */
function draw(n: number): string {
  if (!n)
    return `<b class="s-title">Research &amp; Insights</b><i class="s-line">${COUNT} articles on robot hardware and small business security</i><div class="s-row">${[0, 5, 1, 2].map((i) => `<i style="${photo(i)}"></i>`).join('')}</div>`;
  const p = posts[n - 1]!;
  return `<i class="s-photo" style="${photo(n - 1)}"></i><div class="s-text"><i class="s-when"><em>${p.topic}</em>${p.date}</i><b class="${p.title.length > 56 ? 'long' : ''}">${esc(p.title)}</b><i class="s-line">${esc(p.line)}</i></div><i class="s-count">${n} of ${posts.length}</i>`;
}

export class Slides {
  n = 0;
  private walls = new Set<HTMLElement>();
  /** Put the current slide on the wall of one picture. `wide` is how many pixels the slide is drawn at. */
  hang(on: HTMLElement, corners: Corners, wide: number): void {
    const el = document.createElement('div');
    el.className = 'slides';
    el.setAttribute('aria-hidden', 'true');
    const w = wide,
      h = (wide * H) / W;
    el.style.cssText = `width:${w}px;height:${h}px;--k:${w / W};transform:${pinned(w, h, corners)}`;
    el.append(this.leaf());
    on.append(el);
    this.walls.add(el);
  }
  /** One slide that travels with the camera, so the words stay sharp while two pictures cross. */
  fly(stage: HTMLElement, wide: number): { to: (corners: Corners) => void; land: () => void } {
    const el = document.createElement('div'),
      h = (wide * H) / W;
    el.className = 'slides';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `width:${wide}px;height:${h}px;--k:${wide / W};z-index:1`;
    el.append(this.leaf());
    return {
      to: (q) => {
        el.style.transform = pinned(wide, h, q);
        if (!el.isConnected) stage.append(el);
        stage.classList.add('flying');
      },
      land: () => {
        el.remove();
        stage.classList.remove('flying');
      },
    };
  }
  private leaf(): HTMLElement {
    const s = document.createElement('div');
    s.className = `slide${this.n ? '' : ' first'}`;
    s.innerHTML = draw(this.n);
    return s;
  }
  /** Change the slide. It slides in from the side you asked for. */
  show(n: number, way: 1 | -1, still: boolean): void {
    if (n === this.n) return;
    this.n = n;
    for (const wall of this.walls) {
      const old = [...wall.children] as HTMLElement[],
        next = this.leaf();
      wall.append(next);
      if (still || !wall.closest('.scene.on')) {
        old.forEach((o) => o.remove());
        continue;
      }
      const t = { duration: 460, easing: 'cubic-bezier(.65,0,.2,1)' };
      next.animate([{ transform: `translateX(${100 * way}%)` }, { transform: 'none' }], t);
      const gone = old.map((o) =>
        o.animate([{ transform: 'none' }, { transform: `translateX(${-100 * way}%)` }], { ...t, fill: 'forwards' }),
      );
      void Promise.allSettled(gone.map((a) => a.finished)).then(() => old.forEach((o) => o.remove()));
    }
  }
}
