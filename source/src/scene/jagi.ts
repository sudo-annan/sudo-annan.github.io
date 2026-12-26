/**
 * JAGI: where it drives, what it looks at and how it reacts.
 *
 * It wanders between a few stops in the reception and the server room. When someone points at it, it stops and
 * turns to them. When it is called, it hurries to the first stop, where the conversation takes place.
 */
import { geo, type Box, type View } from './layout.ts';
import { calm } from './stage.ts';
import { Robot, type Camera, type Face, type Pose } from './robot.ts';
import model from './jagi.json';

export type Room = 'home' | 'projects';
type Mode = 'roam' | 'attend' | 'come' | 'talk' | 'away' | 'still';
interface Zoom {
  s: number;
  x: number;
  y: number;
}
const TAU = Math.PI * 2,
  turnTo = (a: number, b: number) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI,
  clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)),
  ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt)),
  any = (a: number, b: number) => a + Math.random() * (b - a);
/** Half the distance between the wheels, along and across, for working out how fast each one turns. */
const REACH = Math.abs(model.wheels[0]![0] as number) + Math.abs(model.wheels[0]![1] as number);

export class Jagi {
  mode: Mode = 'roam';
  room: Room | undefined;
  /** How the camera has moved in on it, in page units. */
  zoom: Zoom = { s: 1, x: 0, y: 0 };
  onmove: (box: Box | undefined, saying: boolean) => void = () => {};
  private robot: Robot;
  private view: View;
  private raf = 0;
  private before = 0;
  private clock = 0;
  private seen = 0;
  private wish = 0;
  // body
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private yaw = 0;
  private spin = 0;
  private lean = 0;
  private pose: Pose = { x: 0, y: 0, yaw: 0, lean: 0, roll: 0, bob: 0, head: [0, 0, 0], wheels: [0, 0, 0, 0] };
  private face: Face = { open: 1, x: 0, y: 0, smile: 0, wait: 0, doubt: 0, talk: 0, t: 0 };
  // plan
  private at = 0;
  private route: number[] = [];
  private pause = 0;
  private gaze: 'ahead' | 'thing' | 'you' = 'ahead';
  private blink = 2;
  private feel: { smile: number; wait: number; doubt: number; talk: number; nod: number; tilt: number } = {
    smile: 0,
    wait: 0,
    doubt: 0,
    talk: 0,
    nod: 0,
    tilt: 0,
  };
  private pointer: { x: number; y: number } | undefined;
  private reading = false;
  private heading: number | undefined;
  private rush = 2.7;
  private size = 0;
  /** 1 is full sharpness. It goes down on machines that cannot keep up. */
  private detail = 1;
  private slow = 0;
  greeted = false;

  constructor(
    private canvas: HTMLCanvasElement,
    view: View,
  ) {
    this.view = view;
    this.robot = new Robot(canvas);
  }
  load(): Promise<void> {
    return this.robot.load();
  }
  private get place() {
    return geo[this.view.shape].jagi[this.room ?? 'home'] as unknown as {
      camera: Camera;
      stops: number[][];
      light: [number, number, number, number];
    };
  }

  // ---------------------------------------------------------------- what the page tells it
  layout(v: View): void {
    const turned = v.shape !== this.view.shape;
    this.view = v;
    if (turned && this.room) this.put(this.mode === 'talk' || this.mode === 'still' ? 0 : 1);
    if (this.room && calm()) this.once();
  }
  /** Appear in a room. */
  enter(room: Room, talking = false): void {
    const same = this.room === room && this.wish === 1;
    this.room = room;
    this.zoom = { s: 1, x: 0, y: 0 };
    this.wish = 1;
    if (!same) {
      this.seen = 0;
      this.put(talking || calm() ? 0 : 1 + Math.floor(Math.random() * 3));
    }
    this.mode = calm() ? 'still' : talking ? 'talk' : 'roam';
    if (this.mode === 'roam') {
      this.route = [];
      this.pause = any(0.2, 0.8);
      this.gaze = 'ahead';
    }
    if (calm()) {
      this.face.open = 1;
      this.once();
    } else this.run();
  }
  /** Leave the picture. */
  leave(): void {
    this.wish = 0;
    if (calm()) {
      this.seen = 0;
      this.room = undefined;
      this.canvas.style.opacity = '0';
      this.onmove(undefined, false);
      return;
    }
    // on a slow computer the fade would drag on into the next room
    setTimeout(() => {
      if (!this.wish) this.hide();
    }, 600);
  }
  hide(): void {
    this.wish = this.seen = 0;
    this.canvas.style.opacity = '0';
    this.onmove(undefined, false);
  }
  /** Someone points at it, or tabs to it. */
  notice(on: boolean): void {
    if (on && this.mode === 'roam') {
      this.mode = 'attend';
      this.feel.smile = 1.1;
    } else if (!on && this.mode === 'attend') {
      this.mode = 'roam';
      this.pause = 0.9;
      this.gaze = 'you';
    }
  }
  /** Called over: it hurries to the first stop. */
  come(): Promise<void> {
    if (calm()) {
      this.put(0);
      this.once();
      return Promise.resolve();
    }
    this.mode = 'come';
    // the floor between any stop and this one is clear, so it comes straight over
    this.route = [0];
    // however far away it is, nobody waits long
    let far = 0,
      [px, py] = [this.x, this.y];
    for (const i of this.route) {
      const s = this.place.stops[i]!;
      far += Math.hypot(s[0]! - px, s[1]! - py);
      [px, py] = [s[0]!, s[1]!];
    }
    this.rush = clamp(far / 1.05, 1.5, 6.5);
    this.feel.smile = 0.9;
    return new Promise((ok) => {
      const t0 = this.clock,
        look = () => {
          if (this.mode !== 'come' || this.clock - t0 > 3) {
            this.mode = 'talk';
            ok();
          } else setTimeout(look, 40);
        };
      look();
    });
  }
  /** Turn round and face a direction, ready to set off. */
  away(yaw: number): void {
    this.mode = 'away';
    this.heading = yaw;
    this.feel.smile = 0.5;
  }
  /** Drive off to the far end. */
  off(): void {
    this.mode = 'roam';
    this.heading = undefined;
    this.pause = 0;
    this.go(this.place.stops.length - 1);
  }
  think(on: boolean): void {
    this.feel.wait = on ? 1 : 0;
    this.feel.tilt = on ? 0.09 : 0;
    if (calm()) this.once();
  }
  speak(kind: string, seconds: number): void {
    this.feel.wait = 0;
    this.feel.talk = seconds;
    this.feel.tilt = kind === 'unsure' ? -0.17 : 0;
    this.feel.doubt = kind === 'unsure' ? 2.6 : 0;
    this.feel.nod = kind === 'answer' || kind === 'offer' || kind === 'go' ? 1 : 0;
    this.feel.smile = kind === 'chat' || kind === 'go' || kind === 'no' ? 1.3 : 0;
    if (calm()) this.once();
  }
  read(on: boolean): void {
    this.reading = on;
  }
  look(p: { x: number; y: number } | undefined): void {
    this.pointer = p;
  }

  // ---------------------------------------------------------------- moving
  private put(i: number): void {
    const s = this.place.stops[i]!;
    this.at = i;
    this.x = s[0]!;
    this.y = s[1]!;
    this.vx = this.vy = this.spin = this.lean = 0;
    this.route = [];
    this.yaw = i ? any(-2.6, 0.4) : this.you() + (this.view.shape === 'landscape' ? 0.32 : 0.12);
  }
  /** The direction of the person looking at the screen. */
  private you(): number {
    const e = this.place.camera.eye;
    return Math.atan2(e[1]! - this.y, e[0]! - this.x);
  }
  /** Stops are in a row and it never skips one, so it always drives round the furniture. */
  private go(to: number): void {
    this.route = [];
    const near = this.nearest(),
      step = Math.sign(to - near);
    if (!step) {
      this.route = [to];
      return;
    }
    for (let i = near + step; i !== to + step; i += step) this.route.push(i);
  }
  private dist(i: number): number {
    const s = this.place.stops[i]!;
    return Math.hypot(s[0]! - this.x, s[1]! - this.y);
  }
  private nearest(): number {
    let best = 0;
    this.place.stops.forEach((_, i) => {
      if (this.dist(i) < this.dist(best)) best = i;
    });
    return best;
  }
  private wander(dt: number): void {
    this.pause -= dt;
    if (this.pause > 0) return;
    const n = this.place.stops.length;
    if (!this.greeted && this.clock > 1.2) {
      this.greeted = true;
      this.go(1);
      return;
    }
    let to = this.at;
    while (to === this.at) to = clamp(this.at + Math.round(any(-2.4, 2.4)), 1, n - 1);
    this.go(to);
  }
  private arrive(i: number): void {
    this.at = i;
    if (this.mode === 'come' && i === 0) {
      this.mode = 'talk';
      return;
    }
    if (this.mode === 'talk') return;
    const thing = this.place.stops[i]!.length > 2,
      r = Math.random();
    this.gaze = i === 1 || r < 0.4 ? 'you' : thing ? 'thing' : r < 0.7 ? 'you' : 'ahead';
    this.pause = this.gaze === 'you' ? any(3.2, 4.6) : any(1.4, 2.6);
    if (this.gaze === 'you') this.feel.smile = any(0, 1) < 0.5 ? 1 : 0;
  }
  private step(dt: number): void {
    const p = this.place,
      hurry = this.mode === 'come' || (this.mode === 'talk' && this.route.length > 0),
      drive = this.mode === 'roam' || hurry;
    this.clock += dt;
    if (this.mode === 'roam' && !this.route.length) this.wander(dt);
    // ---- where it wants to go
    let wx = 0,
      wy = 0;
    if (drive && this.route.length) {
      const i = this.route[0]!,
        s = p.stops[i]!,
        dx = s[0]! - this.x,
        dy = s[1]! - this.y,
        d = Math.hypot(dx, dy),
        last = this.route.length === 1,
        fast = hurry ? this.rush : 0.95;
      if (d < (last ? 0.035 : 0.38)) {
        this.route.shift();
        if (last) this.arrive(i);
      } else {
        const v = fast * (last ? Math.min(1, d / (hurry ? 0.5 + this.rush * 0.16 : 0.55)) + 0.02 : 1),
          off = Math.cos(turnTo(this.yaw, Math.atan2(dy, dx)));
        const k = v * (hurry ? clamp(0.35 + off, 0.35, 1) : clamp(off, 0.06, 1));
        wx = (dx / d) * k;
        wy = (dy / d) * k;
      }
    }
    const grip = (hurry ? Math.max(7.5, this.rush * 4) : 2.6) * dt,
      ax = clamp(wx - this.vx, -grip, grip),
      ay = clamp(wy - this.vy, -grip, grip);
    this.vx += ax;
    this.vy += ay;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.mode === 'talk' && !this.route.length) {
      // the last few centimetres, so the close-up is always framed the same
      this.x = ease(this.x, p.stops[0]![0]!, 7, dt);
      this.y = ease(this.y, p.stops[0]![1]!, 7, dt);
    }
    // ---- which way it faces
    const speed = Math.hypot(this.vx, this.vy),
      you = this.you(),
      wide = this.view.shape === 'landscape';
    let face = this.yaw;
    if (this.mode === 'away') face = this.heading!;
    else if (this.mode === 'attend') face = this.yaw + clamp(turnTo(this.yaw, you), -2.2, 2.2);
    else if (this.mode === 'talk' && !hurry) face = you + (wide ? 0.32 : 0.12);
    else if (hurry && this.route.length === 1 && this.dist(0) < 0.55) face = you + (wide ? 0.32 : 0.12);
    else if (this.route.length) {
      const s = p.stops[this.route[0]!]!;
      face = Math.atan2(s[1]! - this.y, s[0]! - this.x);
    } else if (this.gaze === 'you') face = you + 0.35 * Math.sign(turnTo(you, this.yaw));
    const err = turnTo(this.yaw, face),
      quick = this.mode === 'roam' ? 2.1 : 4.6;
    this.spin = ease(this.spin, clamp(err * 4.2, -quick, quick), 11, dt);
    this.yaw += this.spin * dt;
    // ---- four mecanum wheels, each at its own speed, as on the real one
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw),
      fwd = c * this.vx + s * this.vy,
      side = -s * this.vx + c * this.vy,
      o = this.pose,
      r = model.r;
    model.wheels.forEach(([wx_, wy_], i) => {
      const slip = Math.sign(wx_ as number) * Math.sign(wy_ as number),
        turn = -Math.sign(wy_ as number) * this.spin * REACH;
      o.wheels[i] = (o.wheels[i]! + ((fwd + slip * -side + turn) / r) * dt) % TAU;
    });
    const push = (c * ax + s * ay) / dt;
    this.lean = ease(this.lean, clamp(-push * 0.017, -0.075, 0.075), 9, dt);
    // ---- where it looks
    const f = this.feel,
      ahead = this.route.length ? clamp(err * 0.7, -0.7, 0.7) : 0;
    let hy = ahead,
      hp = 0.03;
    const at = (tx: number, ty: number, tz: number) => {
      hy = clamp(turnTo(this.yaw, Math.atan2(ty - this.y, tx - this.x)), -1.15, 1.15);
      hp = clamp(-Math.atan2(tz - 0.58, Math.hypot(tx - this.x, ty - this.y)), -0.42, 0.3);
    };
    const e = p.camera.eye;
    if (
      this.mode === 'attend' ||
      this.mode === 'talk' ||
      (hurry && speed < 1.4) ||
      (this.mode === 'roam' && !this.route.length && this.gaze === 'you')
    )
      at(e[0]!, e[1]!, e[2]!);
    else if (this.mode === 'roam' && !this.route.length && this.gaze === 'thing') {
      const q = p.stops[this.at]!;
      at(q[2]!, q[3]!, q[4]!);
    }
    let ex = 0,
      ey = 0;
    if (this.mode === 'talk' || this.mode === 'attend') {
      // the eyes go first and the head follows a little
      const [sx, sy] = this.spot(0.58);
      if (this.reading) {
        hy += wide ? 0.3 : 0.05;
        hp += wide ? 0.13 : 0.24;
        ex = wide ? -0.016 : 0;
        ey = -0.008;
      } else if (this.pointer) {
        const dx = clamp((this.pointer.x - sx) / 520, -1, 1),
          dy = clamp((this.pointer.y - sy) / 420, -1, 1);
        ex = dx * 0.022;
        ey = -dy * 0.012;
        hy -= dx * 0.2;
        hp += dy * 0.11;
      }
    }
    f.nod = Math.max(0, f.nod - dt * 1.7);
    f.talk = Math.max(0, f.talk - dt);
    f.smile = Math.max(0, f.smile - dt * 0.75);
    f.doubt = Math.max(0, f.doubt - dt);
    hp += Math.sin(f.nod * Math.PI * 2) * 0.09 * f.nod + (f.talk > 0 ? Math.sin(this.clock * 7.3) * 0.016 : 0);
    const sway = this.mode === 'talk' ? Math.sin(this.clock * 0.9) * 0.018 : 0;
    const k = this.mode === 'roam' ? 4.4 : 7.5;
    o.head[2] = ease(o.head[2], hy + sway, k, dt);
    o.head[1] = ease(o.head[1], hp - this.lean * 0.6, k, dt);
    o.head[0] = ease(o.head[0], f.tilt + (f.doubt > 0 ? 0 : 0) + clamp(-this.spin * 0.02, -0.05, 0.05), 6, dt);
    o.x = this.x;
    o.y = this.y;
    o.yaw = this.yaw;
    o.lean = this.lean;
    o.roll = clamp(-this.spin * fwd * 0.012, -0.03, 0.03);
    o.bob = Math.sin(this.clock * 31) * 0.0007 * Math.min(1, speed);
    // ---- the lights in its face
    this.blink -= dt;
    if (this.blink < -0.17) this.blink = any(1.8, 5.2);
    const shut = this.blink < 0 ? Math.abs(1 + (this.blink / 0.17) * 2) : 1,
      q = this.face;
    q.open = Math.min(shut, 1) * (f.doubt > 0 ? 0.86 : 1);
    q.smile = ease(q.smile, f.smile > 0.12 && f.wait < 0.5 ? 1 : 0, 12, dt);
    q.wait = ease(q.wait, f.wait, 13, dt);
    q.doubt = ease(q.doubt, f.doubt > 0 ? 1 : 0, 8, dt);
    q.talk = f.talk > 0 ? 0.5 + 0.5 * Math.sin(this.clock * 17) * Math.sin(this.clock * 6.1) : 0;
    q.x = ease(q.x, ex, 14, dt);
    q.y = ease(q.y, ey, 14, dt);
    q.t = this.clock;
    this.seen = this.wish > this.seen ? Math.min(1, this.seen + dt / 0.5) : Math.max(this.wish, this.seen - dt / 0.22);
    if (!this.wish && this.seen <= 0) {
      this.room = undefined;
      this.onmove(undefined, false);
    }
  }

  // ---------------------------------------------------------------- drawing
  private project(x: number, y: number, z: number): [number, number] {
    const { camera: c } = this.place,
      v = this.view,
      d = [x - c.eye[0]!, y - c.eye[1]!, z - c.eye[2]!],
      dot = (b: number[]) => d[0]! * b[0]! + d[1]! * b[1]! + d[2]! * b[2]!,
      k = c.f / dot(c.F);
    return [v.w / 2 + k * dot(c.R), v.h / 2 - k * dot(c.U) + c.sh];
  }
  /** A point on it, in screen pixels. */
  private spot(z: number): [number, number] {
    const [px, py] = this.project(this.x, this.y, z),
      v = this.view,
      m = this.zoom;
    return [(px * m.s + m.x) * v.scale + v.x, (py * m.s + m.y) * v.scale + v.y];
  }
  /** Its outline in page units, before any zoom. */
  box(at?: { x: number; y: number }): Box {
    const x = at?.x ?? this.x,
      y = at?.y ?? this.y,
      [cx, foot] = this.project(x, y, 0),
      [, top] = this.project(x, y, 0.7),
      h = foot - top;
    return { x: cx - h * 0.36, y: top, w: h * 0.72, h: h * 1.05 };
  }
  /** Where it stands to talk, in a room it may not be in yet. */
  talkBox(room: Room): Box {
    const was = this.room;
    this.room = room;
    const s = this.place.stops[0]!,
      b = this.box({ x: s[0]!, y: s[1]! });
    this.room = was;
    return b;
  }
  private paint(): void {
    if (!this.room) return;
    const v = this.view,
      m = this.zoom,
      b = this.box(),
      k = m.s * v.scale,
      h = b.h * k,
      cx = (b.x + b.w / 2) * k + m.x * v.scale + v.x,
      top = b.y * k + m.y * v.scale + v.y;
    // the canvas is only as large as the robot, its shadow and its reflection, and it changes size in steps
    const want = Math.max(160, h * 1.3),
      size = Math.pow(1.3, Math.ceil(Math.log(want) / Math.log(1.3)));
    if (size > this.size || size < this.size / 1.8) this.size = size;
    const w = Math.round(this.size),
      tall = Math.min(Math.round(this.size * 1.45), Math.round(v.vh * 1.15)),
      d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / (w * tall))) * this.detail,
      left = Math.round(cx - w / 2),
      up = Math.round(top - this.size * 0.12);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${tall}px`;
    this.canvas.style.transform = `translate(${left}px,${up}px)`;
    const [r0, r1, y0, y1] = this.place.light;
    this.robot.draw({
      pose: this.pose,
      face: this.face,
      camera: this.place.camera,
      page: v,
      win: {
        s: k * d,
        x: (m.x * v.scale + v.x - left) * d,
        y: (m.y * v.scale + v.y - up) * d,
        w: Math.round(w * d),
        h: Math.round(tall * d),
      },
      probes: [r0, r1, clamp((this.y - y0) / (y1 - y0), 0, 1)],
      seen: this.seen,
    });
    this.onmove(
      this.wish ? b : undefined,
      this.mode === 'attend' || (this.mode === 'roam' && !this.route.length && this.gaze === 'you' && this.pause > 0.5),
    );
  }
  private once(): void {
    const p = this.place.camera.eye;
    this.seen = this.wish;
    Object.assign(this.pose, { x: this.x, y: this.y, yaw: this.yaw });
    this.pose.head = [
      this.feel.tilt,
      -0.14,
      clamp(turnTo(this.yaw, Math.atan2(p[1]! - this.y, p[0]! - this.x)), -1, 1),
    ];
    this.face.wait = this.feel.wait;
    this.face.smile = this.feel.smile > 0 ? 1 : 0;
    this.face.t = 1;
    this.paint();
  }
  /** For tests: move time on by hand. */
  advance(ms: number): void {
    for (let t = ms; t > 0; t -= 16) this.step(Math.min(16, t) / 1000);
    this.paint();
  }
  private run(): void {
    if (this.raf) return;
    this.before = 0;
    const tick = (now: number) => {
      if (!this.room) {
        this.raf = 0;
        return;
      }
      const dt = Math.min(0.3, (now - (this.before || now - 16)) / 1000);
      if (this.before) {
        // a second of slow frames means too much to draw
        this.slow = now - this.before > 42 ? this.slow + 1 : Math.max(0, this.slow - 2);
        if (this.slow > 24 && this.detail > 0.4) {
          this.detail *= 0.72;
          this.slow = 0;
        }
      }
      this.before = now;
      // on a slow machine one drawing covers several small steps, so it still arrives in time
      for (let left = Math.max(0.001, dt); left > 0; left -= 0.034) this.step(Math.min(0.034, left));
      this.paint();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}
