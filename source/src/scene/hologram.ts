/**
 * The portrait on the glowing plate.
 *
 * Two drawings (front and three-quarter), always at one uniform scale. When it is touched the picture
 * breaks into grains, the grains gather as an hourglass, and then they settle back into the same place.
 * Positions are kept in "page units": 1 unit is one pixel of the original 1440 x 900 design.
 * The grains are moved on the GPU with WebGL 2 transform feedback.
 */
import face from './face.json';
import { file } from './files.ts';

export type Phase = 'empty' | 'loading' | 'face' | 'scatter' | 'gather' | 'forming' | 'leaving';
type Pose = 0 | 1;

const [RX, RY, RW, RH] = face.region as [number, number, number, number];
const CY = RY + (RH / 2) * 0.86;
const HALF_W = 80,
  HALF_H = 140;
const TURN_STEPS = face.turn.count + 1;

const FLOW = /* glsl */ `
vec2 flow(vec2 p, float t){
  float a=.0105, b=.0235;
  return vec2(
    cos(p.y*a+t*.55+sin(p.x*a*.7))+.55*cos(p.y*b-t*.9+p.x*.006)+.25*cos(p.y*.051+t*1.4),
    -(cos(p.x*a*1.1-t*.45+sin(p.y*a*.8))+.55*cos(p.x*b+t*.8+p.y*.007)+.25*cos(p.x*.047-t*1.2)));
}`;

const MOVE_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 pos; layout(location=1) in vec2 vel; layout(location=2) in vec2 state; layout(location=3) in vec2 origin;
layout(location=4) in vec2 home; layout(location=5) in vec4 rnd;
out vec2 oPos; out vec2 oVel; out vec2 oState; out vec2 oOrigin;
uniform float t, dt, tD, tH, tF, sand; uniform vec3 pointer; uniform vec2 hit; uniform vec2 centre; uniform vec2 half_; uniform float bulb[65];
uniform vec4 region;
${FLOW}
float glass(float y){ float a=min(1.,abs(y)/.86), s=a*a*(3.-2.*a); return half_.x*(.055+.945*pow(max(s,1e-5),.80)*(1.-.10*pow(a,6.))); }
float share(float q){ float f=clamp(q,0.,1.)*64.; int i=min(63,int(f)); return mix(bulb[i],bulb[i+1],f-float(i)); }
void main(){
  vec2 p=pos, v=vel, s=state, o=origin; float s1=rnd.x, s2=rnd.y, s3=rnd.z;
  bool glassOn = tH>-90. && t>=tH, form = tF>-90. && t>=tF;
  if(s.x<.5 && tD>-90. && t>=tD && !glassOn){
    vec2 r=home-hit; float d=length(r);
    if(t>tD+.05+d/620.+.55*s1*s1){ s.x=1.; float k=40.+150.*s2; v=r/(d+12.)*k+vec2((s1-.5)*90.,(s3-.5)*90.-14.); }
  }
  if(s.x>.5 && s.x<1.5 && form){ float q=(home.y-region.y)/region.w; if(t>tF+.80*(1.-q)+.22*s1){ s=vec2(2.,t); o=p; } }
  if(s.x>1.5){
    float d=.62+.30*s2, k=(t-s.y)/d;
    if(k>=1.){ s.x=0.; p=home; v=vec2(0.); }
    else { float m=k*k*k*(k*(6.*k-15.)+10.); vec2 r=home-o; float w=sin(3.14159*k)*(s3-.5)*.34; p=o+r*m+vec2(-r.y,r.x)*w; }
  } else if(s.x>.5){
    if(!glassOn){
      vec2 f=flow(p+vec2(s1,s2)*40.,t)*(46.+44.*s3); vec2 a=(vec2(f.x,f.y-6.)-v)*2.1;
      vec2 e=(p-centre)/vec2(218.,292.); float q=dot(e,e); if(q>1.) a-=e*(q-1.)*150.;
      if(pointer.z>0.){ vec2 r=p-pointer.xy; float l=dot(r,r); a+=r*520.*exp(-l/3600.)/sqrt(l+60.); }
      v+=a*dt; p+=v*dt;
    } else {
      vec2 aim; float K=1., a=t-tH-.30*s2;
      if(s1<.62){
        float X,Y;
        if(s1<.10){ Y=(s3<.5?-1.:1.)*(.91+.09*abs(sin(s2*91.))); X=(abs(sin(s3*523.))*2.-1.)*(half_.x+13.); }
        else if(s1<.30){ Y=(s3*2.-1.)*.90; X=(sin(s2*777.)>0.?1.:-1.)*(glass(Y)+2.5+2.2*abs(sin(s2*331.))); }
        else {
          float od=(s1-.30)/.32, fall=.10, q=sand*(1.+fall), bx=s3*2.-1.;
          float yb=min(.888,.885-(.84-share(1.-od*.80))*1.02+.035*(abs(bx)-.45)*od);
          if(q<od){ Y=-share((od-q)*.80)-.012; X=bx*(glass(Y)-3.); }
          else { float k=(q-od)/fall; if(k<1.){ Y=yb*k*k; X=bx*2.4*(1.-k)+bx*glass(yb)*.35*k*k; } else { Y=yb; X=bx*(glass(yb)-3.)*(.35+.65*smoothstep(1.,2.2,k)); } }
        }
        aim=centre+vec2(X,Y*half_.y);
      } else {
        vec2 f=flow(home+vec2(s2,s3)*300.,t*.6); aim=centre+(home-centre)*vec2(1.05+.5*s2,.80+.35*s3)+f*46.; K=.22;
      }
      if(a>0.){
        float w=smoothstep(0.,.45,a); v+=((aim-p)*90.*w*K*2.4-v*17.457*1.5*w-v*1.5*(1.-w))*dt; p+=v*dt;
        if(s1<.62){ float m=smoothstep(.30,.85,a); m*=m; p=mix(p,aim,m); if(m>.98) v=vec2(0.); }
      } else { p+=v*dt; v*=exp(-1.8*dt); }
    }
  }
  oPos=p; oVel=v; oState=s; oOrigin=o; gl_Position=vec4(0.);
}`;
const EMPTY_FS = `#version 300 es
precision mediump float; out vec4 c; void main(){ c=vec4(0.); }`;

const GRAIN_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 pos; layout(location=2) in vec2 state; layout(location=4) in vec2 home; layout(location=5) in vec4 rnd; layout(location=6) in vec4 tint;
out vec4 vColor; out float vSize;
uniform float t, tD, tH, calm, grain, fade; uniform vec4 region; uniform vec3 view; uniform vec2 size; uniform vec2 anchor; uniform bool resting;
vec3 lin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec3 srgb(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){
  float s1=rnd.x, s2=rnd.y, s3=rnd.z, al=1., rd; vec2 p; vec3 c=lin(tint.rgb);
  gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=1.; vColor=vec4(0.); vSize=1.;
  if(state.x<.5 || resting){ // a light fall of dust from the hem down to the plate
    if(home.y<region.y+region.w*.885 || s1>.10) return;
    float ph=fract(t*.17+s2*5.); p.y=mix(home.y,-6.*s3,ph*ph*.55+ph*.45); p.x=home.x-home.x*.10*ph+5.*sin(t*1.3+s3*30.)*ph;
    al=smoothstep(0.,.12,ph)*(1.-smoothstep(.80,1.,ph))*calm*.62; float w=.18+.34*s3; c=vec3(.95,.60,.27)*w; rd=.95+.5*s3;
  } else {
    p=pos; float br=.10+.55*s2*s2+(s3>.93?.9:0.); vec3 d=c*vec3(1.25,1.2,1.2)+br*vec3(.30,.17,.07+(s1>.6?.10:0.));
    if((tH>-90. && t>=tH) || state.x>1.5){
      vec3 h; float w=.45+.75*s2, k=smoothstep(.05,.70,t-tH-.30*s2);
      if(s1<.10){ w=.12+.80*s3*abs(sin(s2*91.)); h=vec3(1.05,.60,.22)*w; }
      else if(s1<.30) h=vec3(.42,.62,.90)*w;
      else if(s1<.62){ float bx=s3*2.-1.; w=(.16+1.05*s2*s2+(s2>.93?.8:0.))*(.42+.62*sqrt(max(0.,1.-bx*bx))-.16*bx); h=vec3(1.,.50,.12)*w; }
      else { h=vec3(.24,.15,.08)*w; al=mix(1.,s2<.30?.50:0.,k); }
      if(state.x>1.5){ float m=smoothstep(.30,.95,(t-state.y)/(.62+.30*s2)); k*=1.-m; al=mix(al,1.,m); d=mix(d,c,m); }
      d=mix(d,h,k);
    }
    c=d; rd=.92+.62*s2+(s3>.985?.9:0.);
    al*=mix(1.,tint.a,(state.x>1.5||(tD>-90.&&t<tD+1.2))?1.:.35);
  }
  al*=fade; if(al<=.01) return;
  vec2 q=(p+anchor)*view.z+view.xy; gl_Position=vec4(q/size*2.-1.,0.,1.); gl_Position.y=-gl_Position.y;
  float px=rd*view.z*grain; vSize=max(px,1.); gl_PointSize=vSize+1.; al*=min(1.,px*px); vColor=vec4(srgb(c)*al,al);
}`;
const GRAIN_FS = `#version 300 es
precision mediump float; in vec4 vColor; in float vSize; out vec4 c;
void main(){ float r=length(gl_PointCoord-.5)*(vSize+1.); float a=vSize<1.6?clamp(vSize*.5+.9-r,0.,1.):clamp(vSize*.5+.5-r,0.,1.); c=vColor*a; }`;

const PICTURE_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 corner; uniform vec4 box; uniform vec4 region; uniform vec3 view; uniform vec2 size; uniform vec2 anchor; out vec2 vUv; out vec2 vPos;
void main(){ vUv=corner; vec2 p=box.xy+corner*box.zw; vPos=p; vec2 q=(p+anchor)*view.z+view.xy; gl_Position=vec4(q/size*2.-1.,0.,1.); gl_Position.y=-gl_Position.y; }`;
const PICTURE_FS = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUv; in vec2 vPos; out vec4 c;
uniform sampler2D a, b, rnd; uniform vec4 ua, ub; uniform float w, t, tD, tF, cell, fade; uniform vec2 hit; uniform vec4 region; uniform bool holes;
void main(){
  if(holes){
    vec4 r=texelFetch(rnd,ivec2(floor((vPos-region.xy)/cell)),0); vec2 h=region.xy+(floor((vPos-region.xy)/cell)+.5)*cell;
    bool gone = tD>-90. && t>tD+.05+length(h-hit)/620.+.55*r.x*r.x;
    bool back = tF>-90. && t>=tF+.80*(1.-(h.y-region.y)/region.w)+.22*r.x+.62+.30*r.y;
    if(gone && !back) discard;
  }
  vec4 p=texture(a,ua.xy+vUv*ua.zw); if(w>0.) p=mix(p,texture(b,ub.xy+vUv*ub.zw),w); c=p*fade;
}`;

/** Share of a bulb's area, measured from the neck outwards, turned into a height. */
const BULB = (() => {
  const width = (y: number) => {
    const a = Math.min(1, y / 0.86),
      s = a * a * (3 - 2 * a);
    return 0.055 + 0.945 * Math.pow(s, 0.8) * (1 - 0.1 * Math.pow(a, 6));
  };
  const sum = [0];
  for (let i = 1; i <= 2000; i++) sum.push(sum[i - 1]! + width((i / 2000) * 0.84));
  const out = new Float32Array(65);
  let j = 0;
  for (let i = 0; i <= 64; i++) {
    const q = (sum[2000]! * i) / 64;
    while (j < 2000 && sum[j]! < q) j++;
    out[i] = (j / 2000) * 0.84;
  }
  return out;
})();

const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * x * (x * (6 * x - 15) + 10);
};
const image = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

interface Grains {
  count: number;
  hem: number;
  fixed: WebGLBuffer;
  tint: WebGLBuffer;
  start: Float32Array;
}

export class Hologram {
  phase: Phase = 'empty';
  private gl: WebGL2RenderingContext;
  private move!: WebGLProgram;
  private dust!: WebGLProgram;
  private pic!: WebGLProgram;
  private u = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private quad!: WebGLBuffer;
  private quadVao!: WebGLVertexArrayObject;
  private rnd!: WebGLTexture;
  private rndData!: Float32Array;
  private tex: { front?: WebGLTexture; quarter?: WebGLTexture; turn?: WebGLTexture; lids?: WebGLTexture } = {};
  private grains: [Grains?, Grains?] = [];
  private state: WebGLBuffer[] = [];
  private moveVao: WebGLVertexArrayObject[] = [];
  private drawVao: WebGLVertexArrayObject[] = [];
  private tf: WebGLTransformFeedback[] = [];
  private live = 0;
  private bound: Pose = 0;
  private cols: number;
  private rows: number;
  private t = 0;
  private last = 0;
  private raf = 0;
  private tD = -100;
  private tH = -100;
  private tF = -100;
  private sand = 0;
  private sandFrom = 0;
  private sandAim = 0;
  private hit: [number, number] = [0, CY];
  private pose = 0;
  private poseAim = 0;
  private nextBlink = 4;
  private faceAt = 0;
  private fadeFrom = -1;
  private pointer: [number, number, number] = [0, 0, 0];
  private holding = false;
  private ready = false;
  private waiters: Array<() => void> = [];
  /** Where the plate is on the canvas, in canvas pixels, and pixels per page unit. */
  private view: [number, number, number] = [0, 0, 1];
  private follow: { x: number; y: number; k: number; fade: number } = { x: 0, y: 0, k: 1, fade: 1 };
  onphase: (p: Phase) => void = () => {};

  static supported(): boolean {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  }

  constructor(
    private canvas: HTMLCanvasElement,
    private cell: number,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.cols = Math.floor(RW / cell);
    this.rows = Math.floor(RH / cell);
    this.move = this.program(MOVE_VS, EMPTY_FS, ['oPos', 'oVel', 'oState', 'oOrigin']);
    this.dust = this.program(GRAIN_VS, GRAIN_FS);
    this.pic = this.program(PICTURE_VS, PICTURE_FS);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.quadVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.quadVao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const n = this.cols * this.rows;
    this.rndData = new Float32Array(n * 4);
    let s = 88172645;
    const next = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
    for (let i = 0; i < n * 4; i++) this.rndData[i] = next();
    this.rnd = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.rnd);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.cols, this.rows, 0, gl.RGBA, gl.FLOAT, this.rndData);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** The small front picture is enough for the hourglass. Everything else follows. */
  async load(): Promise<void> {
    const small = await image(file('face/front-1x.webp'));
    this.grains[0] = this.scatterMap(small);
    this.tex.front = this.texture(small);
    this.use(0);
  }
  async loadRest(): Promise<void> {
    const [front, quarter, lids] = await Promise.all(
      ['front.webp', 'quarter.webp', 'lids.webp'].map((n) => image(file('face/' + n))),
    );
    this.tex.front = this.texture(front!);
    this.tex.quarter = this.texture(quarter!);
    this.tex.lids = this.texture(lids!);
    this.ready = true;
    this.waiters.splice(0).forEach((f) => f());
    const turn = await image(file('face/turn.webp'));
    this.grains[1] = this.scatterMap(quarter!);
    this.tex.turn = this.texture(turn);
  }
  private whenReady(): Promise<void> {
    return this.ready ? Promise.resolve() : new Promise((f) => this.waiters.push(f));
  }

  /** Put the plate somewhere on the canvas. x and y are canvas pixels, k is pixels per page unit. */
  place(x: number, y: number, k: number): void {
    this.view = [x, y, k];
    if (this.phase === 'face') this.draw();
  }
  /** While the visitor walks past, the cloud moves with the room. */
  drift(x: number, y: number, k: number, fade: number): void {
    this.follow = { x, y, k, fade };
  }
  /** Is this canvas pixel on the head or shoulders? */
  covers(x: number, y: number): boolean {
    const [vx, vy, k] = this.view,
      px = (x - vx) / k,
      py = (y - vy) / k;
    const a = px / 120,
      b = (py - (RY + RH * 0.42)) / 235;
    return a * a + b * b < 1;
  }
  point(x: number, y: number, over: boolean): void {
    const [vx, vy, k] = this.view;
    this.pointer = [(x - vx) / k, (y - vy) / k, over ? 1 : 0];
  }

  /** Start from loose dust, run the hourglass, then show the face. `progress` drives the sand. */
  async arrive(progress: Promise<unknown>): Promise<void> {
    if (!this.grains[0]) return;
    this.follow = { x: 0, y: 0, k: 1, fade: 1 };
    this.pose = this.poseAim = 0;
    this.use(0);
    this.t = 0;
    this.tD = -5;
    this.tH = -100;
    this.tF = -100;
    this.sand = 0;
    this.fadeFrom = 0;
    this.hit = [0, CY];
    this.set('loading');
    const g = this.gl;
    g.enable(g.RASTERIZER_DISCARD);
    this.t = -1.6;
    this.tD = -4;
    for (let i = 0; i < 64; i++) this.step(1 / 40);
    g.disable(g.RASTERIZER_DISCARD);
    this.t = 0;
    this.tH = 0.05;
    this.sandFrom = 0.75;
    this.sandAim = 0.6;
    this.run();
    const started = this.phase;
    await Promise.all([progress, this.whenReady(), new Promise((f) => setTimeout(f, 1500))]);
    if (this.phase !== started) return;
    this.sandAim = 1;
    await this.until(() => this.sand > 0.985 || this.phase !== 'loading');
    if (this.phase === 'loading') this.settle();
  }
  /** Break up from the point that was touched. Holds while the pointer stays on it. */
  scatter(x: number, y: number): void {
    if (this.phase !== 'face') return;
    const [vx, vy, k] = this.view;
    this.hit = [(x - vx) / k, (y - vy) / k];
    this.breakUp();
    this.set('scatter');
    this.holding = true;
    this.run();
    void this.regather();
  }
  release(): void {
    this.holding = false;
  }
  private is(p: Phase): boolean {
    return this.phase === p;
  }
  private async regather(): Promise<void> {
    await this.until(() => (this.t > this.tD + 1.6 && !this.holding) || this.phase !== 'scatter');
    if (this.phase !== 'scatter') return;
    this.tH = this.t;
    this.sand = 0;
    this.sandFrom = this.t + 0.7;
    this.sandAim = 1;
    this.set('gather');
    await this.until(() => this.sand > 0.985 || !this.is('gather'));
    if (this.is('gather')) this.settle();
  }
  /** Break up for good: the visitor has chosen a door. */
  leave(x = this.view[0] + 170 * this.view[2], y = this.view[1] - 330 * this.view[2]): void {
    if (this.phase === 'empty' || this.phase === 'leaving') return;
    const [vx, vy, k] = this.view;
    this.hit = [(x - vx) / k, (y - vy) / k];
    if (this.phase === 'face') this.breakUp();
    else {
      this.tH = -100;
      if (this.tF > -90) {
        this.tF = -100;
        this.tD = this.t - 0.3;
      }
    }
    this.pointer[2] = 0;
    this.set('leaving');
    this.run();
  }
  clear(): void {
    this.set('empty');
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    const g = this.gl;
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
  }
  /** No loader, no dust: for people who prefer less motion. */
  async still(): Promise<void> {
    await this.whenReady();
    this.follow = { x: 0, y: 0, k: 1, fade: 1 };
    this.pose = this.poseAim = 0;
    this.use(0);
    this.t = 0;
    this.tD = this.tH = this.tF = -100;
    this.fadeFrom = -1;
    this.faceAt = -99;
    this.nextBlink = 1e9;
    this.set('face');
    this.draw();
  }
  look(aside: boolean): void {
    if (this.tex.turn && this.grains[1]) this.poseAim = aside ? 1 : 0;
  }

  private set(p: Phase): void {
    this.phase = p;
    this.onphase(p);
  }
  private breakUp(): void {
    const near: Pose = this.pose > 0.5 ? 1 : 0;
    this.use(near);
    this.pose = this.poseAim = near;
    this.tD = this.t;
    this.tH = this.tF = -100;
  }
  private settle(): void {
    this.tF = this.t;
    this.set('forming');
    void this.until(() => this.t > this.tF + 2.0 || this.phase !== 'forming').then(() => {
      if (this.phase !== 'forming') return;
      this.tD = this.tH = this.tF = -100;
      this.faceAt = this.t;
      this.nextBlink = this.t + 1.8;
      this.set('face');
    });
  }
  private checks: Array<{ test: () => boolean; done: () => void }> = [];
  private until(test: () => boolean): Promise<void> {
    return new Promise((done) => {
      if (test()) done();
      else this.checks.push({ test, done });
    });
  }

  private run(): void {
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      this.raf = 0;
      if (this.phase === 'empty') return;
      const gap = now - this.last;
      const idle = this.phase === 'face' && this.pose === this.poseAim && !(this.t > this.nextBlink - 0.05);
      if (idle && gap < 30) {
        this.raf = requestAnimationFrame(tick);
        return;
      }
      this.last = now;
      this.advance(Math.min(0.05, gap / 1000));
      this.draw();
      if (!this.raf) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  private advance(dt: number): void {
    const g = this.gl;
    if (this.phase === 'face') {
      this.t += dt;
      const d = dt / 1.05;
      this.pose =
        this.pose < this.poseAim ? Math.min(this.poseAim, this.pose + d) : Math.max(this.poseAim, this.pose - d);
    } else {
      const n = Math.max(1, Math.ceil(dt * 70));
      g.enable(g.RASTERIZER_DISCARD);
      for (let i = 0; i < n; i++) this.step(dt / n);
      g.disable(g.RASTERIZER_DISCARD);
    }
    if (this.tH > -90 && this.t > this.sandFrom)
      this.sand = Math.min(
        this.sandAim,
        this.sand + dt * (this.sandAim < 1 ? 0.42 * (1.05 - this.sand / this.sandAim) : 0.95),
      );
    this.checks = this.checks.filter((c) => {
      if (c.test()) {
        c.done();
        return false;
      }
      return true;
    });
  }
  private step(dt: number): void {
    const g = this.gl,
      G = this.grains[this.bound]!;
    this.t += dt;
    const p = this.move;
    g.useProgram(p);
    const to = 1 - this.live;
    this.f(p, 't', this.t);
    this.f(p, 'dt', dt);
    this.f(p, 'tD', this.tD);
    this.f(p, 'tH', this.tH);
    this.f(p, 'tF', this.tF);
    this.f(p, 'sand', ease(this.sand) * 0.55 + this.sand * 0.45);
    g.uniform3fv(this.loc(p, 'pointer'), this.pointer);
    g.uniform2fv(this.loc(p, 'hit'), this.hit);
    g.uniform2f(this.loc(p, 'centre'), 0, CY);
    g.uniform2f(this.loc(p, 'half_'), HALF_W, HALF_H);
    g.uniform1fv(this.loc(p, 'bulb[0]'), BULB);
    g.uniform4f(this.loc(p, 'region'), RX, RY, RW, RH);
    g.bindVertexArray(this.moveVao[this.live]!);
    g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, this.tf[to]!);
    g.beginTransformFeedback(g.POINTS);
    g.drawArrays(g.POINTS, 0, G.count);
    g.endTransformFeedback();
    g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, null);
    g.bindVertexArray(null);
    this.live = to;
  }
  private draw(): void {
    const g = this.gl,
      c = this.canvas,
      G = this.grains[this.bound];
    g.viewport(0, 0, c.width, c.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    if (!G) return;
    const F = this.follow,
      [vx, vy, k] = this.view,
      view: [number, number, number] = [vx * F.k + F.x, vy * F.k + F.y, k * F.k],
      fade = F.fade * (this.fadeFrom >= 0 ? Math.min(1, (this.t - this.fadeFrom) / 0.5) : 1);
    const face_ = this.phase === 'face',
      holes = !face_;
    if (this.phase !== 'loading' || this.tF > -90) this.picture(view, fade, holes);
    const p = this.dust;
    g.useProgram(p);
    this.f(p, 't', this.t);
    this.f(p, 'tD', this.tD);
    this.f(p, 'tH', this.tH);
    this.f(p, 'fade', fade);
    this.f(p, 'grain', 0.55 * (1 + this.cell));
    this.f(p, 'calm', face_ ? Math.min(1, Math.max(0, (this.t - this.faceAt) / 0.8)) : 0);
    g.uniform4f(this.loc(p, 'region'), RX, RY, RW, RH);
    g.uniform3fv(this.loc(p, 'view'), view);
    g.uniform2f(this.loc(p, 'size'), c.width, c.height);
    g.uniform2f(this.loc(p, 'anchor'), 0, 0);
    g.uniform1i(this.loc(p, 'resting'), face_ ? 1 : 0);
    g.bindVertexArray(this.drawVao[this.live]!);
    g.drawArrays(g.POINTS, 0, face_ ? G.hem : G.count);
    g.bindVertexArray(null);
  }
  private picture(view: [number, number, number], fade: number, holes: boolean): void {
    const g = this.gl,
      p = this.pic;
    if (!this.tex.front) return;
    g.useProgram(p);
    g.bindVertexArray(this.quadVao);
    const full = [0, 0, 1, 1],
      { cols, rows } = face.turn;
    const cellOf = (i: number): [WebGLTexture, number[]] =>
      i <= 0
        ? [this.tex.front!, full]
        : i >= TURN_STEPS
          ? [this.tex.quarter!, full]
          : [this.tex.turn!, [((i - 1) % cols) / cols, Math.floor((i - 1) / cols) / rows, 1 / cols, 1 / rows]];
    const e = this.pose * this.pose * (3 - 2 * this.pose),
      at = e * TURN_STEPS,
      i = Math.min(TURN_STEPS - 1, Math.floor(at)),
      w = this.pose === 0 ? 0 : this.pose === 1 ? 1 : at - i;
    const [ta, ua] = cellOf(this.pose === 1 ? TURN_STEPS : i),
      [tb, ub] = this.pose === 0 || this.pose === 1 ? [ta, ua] : cellOf(i + 1);
    const bind = (n: number, name: string, t: WebGLTexture) => {
      g.activeTexture(g.TEXTURE0 + n);
      g.bindTexture(g.TEXTURE_2D, t);
      g.uniform1i(this.loc(p, name), n);
    };
    bind(0, 'a', ta);
    bind(1, 'b', tb);
    bind(2, 'rnd', this.rnd);
    g.uniform4fv(this.loc(p, 'ua'), ua);
    g.uniform4fv(this.loc(p, 'ub'), ub);
    this.f(p, 'w', this.pose === 0 || this.pose === 1 ? 0 : w);
    this.f(p, 't', this.t);
    this.f(p, 'tD', this.phase === 'loading' || (this.phase === 'forming' && this.tD < 0) ? -50 : this.tD);
    this.f(p, 'tF', this.tF);
    this.f(p, 'cell', this.cell);
    this.f(p, 'fade', fade);
    g.uniform2fv(this.loc(p, 'hit'), this.hit);
    g.uniform1i(this.loc(p, 'holes'), holes ? 1 : 0);
    g.uniform4f(this.loc(p, 'region'), RX, RY, RW, RH);
    g.uniform4f(this.loc(p, 'box'), RX, RY, RW, RH);
    g.uniform3fv(this.loc(p, 'view'), view);
    g.uniform2f(this.loc(p, 'size'), this.canvas.width, this.canvas.height);
    g.uniform2f(this.loc(p, 'anchor'), 0, 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (!holes && this.tex.lids && (this.pose === 0 || this.pose === 1)) this.blink(p);
    g.bindVertexArray(null);
  }
  private blink(p: WebGLProgram): void {
    const g = this.gl,
      d = (this.t - this.nextBlink) / 0.11;
    if (d > 1) {
      this.nextBlink = this.t + 3.2 + Math.random() * 3.6;
      return;
    }
    if (d < -1) return;
    const shut = Math.pow(1 - Math.abs(d), 0.65),
      level = shut > 0.85 ? 2 : shut > 0.52 ? 1 : shut > 0.17 ? 0 : -1;
    if (level < 0) return;
    const side = this.pose === 1 ? 'quarter' : 'front',
      [x, y, w, h] = face.lids[side] as [number, number, number, number],
      [sw, sh] = face.lids.sheet as [number, number],
      row = face.lids.rows[(side === 'front' ? 0 : 3) + level]!;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.tex.lids!);
    g.uniform4f(this.loc(p, 'ua'), 0, row / sh, w / sw, h / sh);
    g.uniform4f(this.loc(p, 'box'), RX + x / 2, RY + y / 2, w / 2, h / 2);
    this.f(p, 'w', 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  /** One grain for every cell of the picture that has something in it. Grains near the hem come first. */
  private scatterMap(img: HTMLImageElement): Grains {
    const { cols, rows, cell, gl } = this,
      c = document.createElement('canvas');
    c.width = cols;
    c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, cols, rows);
    const d = x.getImageData(0, 0, cols, rows).data;
    const hem: number[] = [],
      rest: number[] = [];
    for (let i = 0; i < cols * rows; i++) {
      if (d[i * 4 + 3]! < 20) continue;
      (Math.floor(i / cols) + 0.5) * cell > RH * 0.885 && this.rndData[i * 4]! <= 0.1 ? hem.push(i) : rest.push(i);
    }
    const all = hem.concat(rest),
      n = all.length,
      fixed = new Float32Array(n * 6),
      tint = new Uint8Array(n * 4),
      start = new Float32Array(n * 8);
    all.forEach((i, j) => {
      const hx = RX + ((i % cols) + 0.5) * cell,
        hy = RY + (Math.floor(i / cols) + 0.5) * cell;
      fixed.set([hx, hy, ...this.rndData.subarray(i * 4, i * 4 + 4)], j * 6);
      tint.set([d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!, Math.min(255, (d[i * 4 + 3]! / 190) * 255)], j * 4);
      start[j * 8] = hx;
      start[j * 8 + 1] = hy;
    });
    const buf = (data: ArrayBufferView) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    return { count: n, hem: hem.length, fixed: buf(fixed), tint: buf(tint), start };
  }
  /** Point the simulation at one of the two drawings, with every grain in place. */
  private use(pose: Pose): void {
    const g = this.gl,
      G = this.grains[pose]!;
    this.bound = pose;
    this.live = 0;
    for (const o of this.moveVao) g.deleteVertexArray(o);
    for (const o of this.drawVao) g.deleteVertexArray(o);
    for (const o of this.tf) g.deleteTransformFeedback(o);
    for (const o of this.state) g.deleteBuffer(o);
    this.state = [0, 1].map(() => {
      const b = g.createBuffer()!;
      g.bindBuffer(g.ARRAY_BUFFER, b);
      g.bufferData(g.ARRAY_BUFFER, G.start, g.DYNAMIC_COPY);
      return b;
    });
    const attr = (i: number, n: number, stride: number, off: number, type: number = g.FLOAT, norm = false) => {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, n, type, norm, stride, off);
    };
    const vao = (b: WebGLBuffer, draw: boolean) => {
      const v = g.createVertexArray()!;
      g.bindVertexArray(v);
      g.bindBuffer(g.ARRAY_BUFFER, b);
      attr(0, 2, 32, 0);
      if (!draw) attr(1, 2, 32, 8);
      attr(2, 2, 32, 16);
      if (!draw) attr(3, 2, 32, 24);
      g.bindBuffer(g.ARRAY_BUFFER, G.fixed);
      attr(4, 2, 24, 0);
      attr(5, 4, 24, 8);
      if (draw) {
        g.bindBuffer(g.ARRAY_BUFFER, G.tint);
        attr(6, 4, 4, 0, g.UNSIGNED_BYTE, true);
      }
      g.bindVertexArray(null);
      g.bindBuffer(g.ARRAY_BUFFER, null);
      return v;
    };
    this.moveVao = this.state.map((b) => vao(b, false));
    this.drawVao = this.state.map((b) => vao(b, true));
    this.tf = this.state.map((b) => {
      const t = g.createTransformFeedback()!;
      g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, t);
      g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, b);
      g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, null);
      return t;
    });
    g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, null);
  }
  private texture(img: HTMLImageElement): WebGLTexture {
    const g = this.gl,
      t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.generateMipmap(g.TEXTURE_2D);
    for (const [k, v] of [
      [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR],
      [g.TEXTURE_MAG_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
      [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
    ] as const)
      g.texParameteri(g.TEXTURE_2D, k, v);
    return t;
  }
  private program(vs: string, fs: string, out?: string[]): WebGLProgram {
    const g = this.gl,
      p = g.createProgram()!;
    for (const [type, src] of [
      [g.VERTEX_SHADER, vs],
      [g.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? 'shader');
      g.attachShader(p, s);
    }
    if (out) g.transformFeedbackVaryings(p, out, g.INTERLEAVED_ATTRIBS);
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? 'link');
    this.u.set(p, new Map());
    return p;
  }
  private loc(p: WebGLProgram, n: string): WebGLUniformLocation | null {
    const m = this.u.get(p)!;
    if (!m.has(n)) m.set(n, this.gl.getUniformLocation(p, n));
    return m.get(n)!;
  }
  private f(p: WebGLProgram, n: string, v: number): void {
    this.gl.uniform1f(this.loc(p, n), v);
  }
}
