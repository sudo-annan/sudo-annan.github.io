/**
 * Draws JAGI live, on a clear canvas that sits exactly over the room picture.
 *
 * It uses the same camera as the picture, light captured from the same room, and the same colour table, so it
 * belongs in the scene. The floor gets a soft shadow and a reflection. Everything is in metres; z is up.
 */
import model from './jagi.json';
import { file } from './files.ts';

type V3 = [number, number, number];
export interface Camera {
  eye: number[];
  R: number[];
  U: number[];
  F: number[];
  /** Focal length, and how far the picture is shifted, in page units. */
  f: number;
  sh: number;
}
export interface Pose {
  x: number;
  y: number;
  yaw: number;
  lean: number;
  roll: number;
  bob: number;
  head: V3; // roll, pitch, yaw
  wheels: [number, number, number, number];
}
export interface Face {
  open: number;
  x: number;
  y: number;
  /** 0 plain, 1 happy */
  smile: number;
  /** 0 eyes, 1 three dots that wait */
  wait: number;
  /** one eye a little narrower */
  doubt: number;
  talk: number;
  t: number;
}
/** Page units to canvas pixels. */
export interface Window2D {
  s: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

type M4 = Float32Array;
const mul = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] =
        a[r]! * b[c * 4]! + a[4 + r]! * b[c * 4 + 1]! + a[8 + r]! * b[c * 4 + 2]! + a[12 + r]! * b[c * 4 + 3]!;
  return o;
};
/** Turn about x, then y, then z, and move: the order Blender uses. */
const place = (x: number, y: number, z: number, a = 0, b = 0, c = 0): M4 => {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return new Float32Array([
    cc * cb,
    sc * cb,
    -sb,
    0,
    cc * sb * sa - sc * ca,
    sc * sb * sa + cc * ca,
    cb * sa,
    0,
    cc * sb * ca + sc * sa,
    sc * sb * ca - cc * sa,
    cb * ca,
    0,
    x,
    y,
    z,
    1,
  ]);
};
const scaled = (k: number): M4 => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]);

/** The paints, in the order the model file counts them: colour, then roughness, metal, coat, coat roughness. */
const PAINT: Array<[V3, number, number, number, number]> = [
  [[0.4, 0.385, 0.355], 0.4, 0, 0.35, 0.16], // shell
  [[0.014, 0.015, 0.018], 0.42, 0.2, 0.15, 0.3], // dark plastic
  [[0.012, 0.012, 0.014], 0.42, 0, 0.15, 0.35], // black
  [[0.016, 0.016, 0.017], 0.72, 0, 0, 0.5], // rubber
  [[0.62, 0.25, 0.018], 0.4, 0, 0, 0.5], // hubs
  [[0.55, 0.55, 0.56], 0.26, 1, 0, 0.5], // steel
  [[0.78, 0.5, 0.18], 0.26, 1, 0, 0.5], // brass
  [[0.004, 0.0045, 0.006], 0.07, 0, 1, 0.05], // visor
  [[0.012, 0.028, 0.085], 0.85, 0, 0, 0.5], // foam
  [[0.62, 0.19, 0.018], 0.32, 0, 0.6, 0.15], // ribbon cable
  [[0.6, 0.61, 0.63], 0.34, 1, 0, 0.5], // aluminium
  [[0.003, 0.003, 0.004], 0.7, 0, 0, 0.5], // grooves
  [[0.05, 0.42, 0.36], 0.1, 0, 1, 0.05], // glass deck
  [[0, 0, 0], 0.5, 0, 0, 0.5], // tail light
];

const CAMERA = /* glsl */ `
uniform vec3 eye, cR, cU, cF; uniform vec2 lens; uniform vec4 win; uniform vec2 size, page;
vec4 project(vec3 w){
  vec3 d=w-eye; float z=dot(d,cF); vec2 p=vec2(page.x*.5*z+lens.x*dot(d,cR), (page.y*.5+lens.y)*z-lens.x*dot(d,cU));
  vec2 q=p*win.x+win.yz*z; return vec4((q.x/size.x*2.-z),(z-q.y/size.y*2.),(z-.2)/(40.-.2)*2.*z-z,z);
}`;
const LIGHT = /* glsl */ `
uniform sampler2D light, table; uniform vec3 probes; uniform float yaw;
const float PI=3.14159265, ROWS=${'7.'};
vec3 dec(vec3 c){ return (exp2(c*11.5855)-1.)/48.; }
vec3 at(vec2 o, vec2 n, vec2 uv, float row){ vec2 p=o+clamp(uv*n,vec2(.5),n-.5); return dec(texture(light,vec2(p.x/512.,(p.y+row*160.)/(ROWS*160.))).rgb); }
vec2 globe(vec3 d){ return vec2(.5-atan(d.y,d.x)/(2.*PI), .5-asin(clamp(d.z,-1.,1.))/PI); }
vec3 shine1(vec3 d, float r, float row){
  vec2 uv=globe(d); if(r<.18) return mix(at(vec2(0),vec2(256,128),uv,row),at(vec2(256,0),vec2(128,64),uv,row),clamp((r-.04)/.14,0.,1.));
  if(r<.32) return mix(at(vec2(256,0),vec2(128,64),uv,row),at(vec2(384,0),vec2(128,64),uv,row),(r-.18)/.14);
  if(r<.48) return mix(at(vec2(384,0),vec2(128,64),uv,row),at(vec2(256,64),vec2(128,64),uv,row),(r-.32)/.16);
  return mix(at(vec2(256,64),vec2(128,64),uv,row),at(vec2(384,64),vec2(128,64),uv,row),min(1.,(r-.48)/.22));
}
vec3 own(vec3 d){ float c=cos(yaw), s=sin(yaw); return vec3(c*d.x+s*d.y,-s*d.x+c*d.y,d.z); }
vec3 shine(vec3 d, float r){ return mix(shine1(d,r,probes.x),shine1(d,r,probes.y),probes.z)+shine1(own(d),r,0.); }
vec3 glow1(vec3 n, float row){ return at(vec2(0,128),vec2(64,32),globe(n),row); }
vec3 glow(vec3 n){ return mix(glow1(n,probes.x),glow1(n,probes.y),probes.z)+glow1(own(n),0.); }
vec3 film(vec3 c){ // scene light to screen colour, the same way as the room pictures
  vec3 v=clamp((log2(max(c,1e-5))+10.)/16.,0.,1.)*31.; float b=floor(v.z), k=v.z-b; vec2 p=vec2(v.x+.5,v.y+.5)/vec2(1024.,32.);
  return mix(texture(table,p+vec2(b/32.,0.)).rgb,texture(table,p+vec2(min(31.,b+1.)/32.,0.)).rgb,k);
}`;
const BODY_VS = /* glsl */ `#version 300 es
precision highp float; layout(location=0) in vec3 pos; layout(location=1) in vec4 nrm; layout(location=2) in vec2 kind;
uniform mat4 model, bent; uniform float flip, scale; ${CAMERA}
out vec3 vW, vN, vL; out float vHide; flat out int vMat;
void main(){ vec3 p=pos*scale; vec4 w=model*vec4(p,1.); vec3 n=mat3(model)*nrm.xyz; if(nrm.w>0.){ w=mix(w,bent*vec4(p,1.),nrm.w); n=mix(n,mat3(bent)*nrm.xyz,nrm.w); }
  vL=p; vW=w.xyz; vN=n; vHide=kind.y/255.; vMat=int(kind.x+.5); if(flip<0.) w.z=-w.z; gl_Position=project(w.xyz); }`;
const BODY_FS = /* glsl */ `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; in vec3 vW, vN, vL; in float vHide; flat in int vMat; out vec4 c;
uniform vec3 eye; uniform float flip, tail, seen; uniform vec4 look, mood; uniform float clock; uniform vec4 paint[28];
${LIGHT}
float bar(vec2 p, float h, float r){ p.y-=clamp(p.y,-h,h); return length(p)-r; }
float arc(vec2 p, float R, float r, float a){ p.y+=R*.62; float t=clamp(atan(p.x,p.y),-a,a); return length(p-R*vec2(sin(t),cos(t)))-r; }
float eyes(vec2 q){ // metres on the visor, x to the robot's left
  float d=1.;
  for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec2 p=q-vec2(s*.050+look.x,look.y); float open=look.z*(1.-(s>0.?.45:0.)*mood.z), h=max(0.,.0215*open-.0085*min(1.,open*1.5)+.0002), r=.0088*mix(.35,1.,smoothstep(0.,.35,open));
    float e=bar(p,h,r), a=arc(p,.0195,.0062,1.02); d=min(d,mix(e,a,mood.x)); }
  float w=1.; for(int i=0;i<3;i++){ float k=sin(clock*7.-float(i)*.9); w=min(w,length(q-vec2(float(1-i)*.030,.0035*k))-(.0066+.0012*k)); }
  return mix(d,w,mood.y);
}
void main(){
  vec3 N=normalize(vN), V=normalize(eye-vec3(vW.xy,vW.z)); if(flip<0.) V=normalize(vec3(eye.xy,-eye.z)-vW); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
  vec4 a=paint[vMat*2], b=paint[vMat*2+1]; vec3 base=a.rgb; float rough=a.w, metal=b.x, coat=b.y, cr=b.z;
  float grain=fract(sin(dot(floor(vL*900.),vec3(12.9898,78.233,37.719)))*43758.5453); rough=clamp(rough+(grain-.5)*.05,.04,1.);
  float nv=clamp(dot(N,V),0.,1.), hide=pow(vHide,1.25)*mix(.60,1.,smoothstep(0.,.12,vW.z)); vec3 R=reflect(-V,N);
  float so=clamp(pow(nv+hide,exp2(-16.*rough-1.))-1.+hide,0.,1.);
  vec3 F0=mix(vec3(.04),base,metal); vec4 q=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 AB=vec2(-1.04,1.04)*a4+q.zw;
  vec3 col=glow(N)*base*(1.-metal)*hide+shine(R,rough)*(F0*AB.x+AB.y)*so;
  if(coat>0.){ float f=(.04+.96*pow(1.-nv,5.))*coat; col=col*(1.-f)+shine(R,cr)*f*mix(so,1.,.3); }
  if(vMat==12) col+=vec3(.05,.75,.62)*.10;
  if(vMat==13) col+=vec3(1.,.44,.09)*5.*tail;
  if(vMat==7 && vL.x>.03){ vec2 q2=vec2(vL.y,vL.z-.098); float d=eyes(q2), px=max(fwidth(d),1e-5), on=1.-smoothstep(-px*.7,px*.7,d), halo=exp(-max(d,0.)*150.)*.05+exp(-max(d,0.)*45.)*.005; float hot=2.3*(1.+.18*mood.w);
    col+=vec3(1.,.47,.10)*(on*hot*(.82+.18*smoothstep(0.,-.006,d))+halo*hot*2.4); }
  if(flip<0.){ float up=vW.z, f=.07+.95*pow(1.-clamp(V.z*-1.,0.,1.),3.); c=vec4(film(col*f*1.15+.0016),1.)*exp(-up*2.3)*.95; }
  else c=vec4(film(col*.88),1.);
  c*=seen;
}`;
const FLOOR_VS = /* glsl */ `#version 300 es
precision highp float; layout(location=0) in vec2 corner; uniform vec3 at; ${CAMERA}
uniform float yaw; out vec2 p; void main(){ p=corner*.62; float c=cos(yaw), s=sin(yaw); gl_Position=project(vec3(at.xy+vec2(c*p.x-s*p.y,s*p.x+c*p.y),0.)); }`;
const FLOOR_FS = /* glsl */ `#version 300 es
precision highp float; in vec2 p; out vec4 c; uniform float seen;
float rect(vec2 q, vec2 h, float r){ q=abs(q)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){ float d=rect(p,vec2(.185,.185),.05), wide=1.-smoothstep(-.10,.30,d), near=1.-smoothstep(-.05,.055,d); c=vec4(0.,0.,0.,(wide*wide*.42+near*.38)*seen); }`;
const MIRROR_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 corner; out vec2 uv; void main(){ uv=corner*.5+.5; gl_Position=vec4(corner,0.,1.); }`;
const MIRROR_FS = /* glsl */ `#version 300 es
precision highp float; precision highp sampler2D; in vec2 uv; out vec4 c; uniform sampler2D picture; uniform vec2 size; uniform float foot, metre;
void main(){ // the tiles are not a perfect mirror: the further down, the softer
  float below=max(0.,(1.-uv.y)*size.y-foot)/metre, r=(.004+below*.050)*metre; vec4 s=vec4(0.); float n=0.;
  for(int i=0;i<20;i++){ float a=float(i)*2.39996, k=sqrt((float(i)+.5)/20.); vec2 o=vec2(cos(a)*.75,sin(a)*1.35)*k*r/size; s+=textureLod(picture,uv+o,max(0.,log2(r*.30))); n+=1.; }
  c=s/n; }`;

export class Robot {
  private gl: WebGL2RenderingContext;
  private body!: WebGLProgram;
  private floor!: WebGLProgram;
  private mirror!: WebGLProgram;
  private parts = new Map<string, { vao: WebGLVertexArrayObject; n: number; scale: number }>();
  private quad!: WebGLVertexArrayObject;
  private light!: WebGLTexture;
  private table!: WebGLTexture;
  private target?: { fb: WebGLFramebuffer; tex: WebGLTexture; depth: WebGLRenderbuffer; w: number; h: number };
  private at = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  ready = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    });
    if (!gl) throw new Error('This browser has no WebGL 2');
    this.gl = gl;
  }
  async load(): Promise<void> {
    const gl = this.gl;
    const [bin, light, table] = await Promise.all([
      fetch(file('jagi/jagi.bin')).then((r) => r.arrayBuffer()),
      this.picture('jagi/light.webp'),
      this.picture('jagi/colour.png'),
    ]);
    this.body = this.program(BODY_VS, BODY_FS);
    this.floor = this.program(FLOOR_VS, FLOOR_FS);
    this.mirror = this.program(MIRROR_VS, MIRROR_FS);
    for (const [name, g] of Object.entries(model.groups)) {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, g.at, g.verts * 12), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.BYTE, true, 12, 6);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, false, 12, 10);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bin, g.iat, g.index), gl.STATIC_DRAW);
      this.parts.set(name, { vao, n: g.index, scale: g.scale });
    }
    this.quad = gl.createVertexArray()!;
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.light = this.texture(light);
    this.table = this.texture(table);
    const flat = new Float32Array(PAINT.length * 8);
    PAINT.forEach(([c, r, m, k, kr], i) => flat.set([...c, r, m, k, kr, 0], i * 8));
    gl.useProgram(this.body);
    gl.uniform4fv(this.u(this.body, 'paint'), flat);
    this.ready = true;
  }
  private async picture(p: string): Promise<ImageBitmap> {
    const b = await (await fetch(file(p))).blob();
    return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  }
  private texture(i: ImageBitmap): WebGLTexture {
    const gl = this.gl,
      t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  private program(vs: string, fs: string): WebGLProgram {
    const gl = this.gl,
      p = gl.createProgram()!;
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader');
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'program');
    this.at.set(p, new Map());
    return p;
  }
  private u(p: WebGLProgram, n: string): WebGLUniformLocation | null {
    const m = this.at.get(p)!;
    if (!m.has(n)) m.set(n, this.gl.getUniformLocation(p, n));
    return m.get(n)!;
  }
  private camera(p: WebGLProgram, c: Camera, v: Window2D, page: { w: number; h: number }): void {
    const gl = this.gl;
    gl.uniform3fv(this.u(p, 'eye'), c.eye);
    gl.uniform3fv(this.u(p, 'cR'), c.R);
    gl.uniform3fv(this.u(p, 'cU'), c.U);
    gl.uniform3fv(this.u(p, 'cF'), c.F);
    gl.uniform2f(this.u(p, 'lens'), c.f, c.sh);
    gl.uniform4f(this.u(p, 'win'), v.s, v.x, v.y, 0);
    gl.uniform2f(this.u(p, 'size'), v.w, v.h);
    gl.uniform2f(this.u(p, 'page'), page.w, page.h);
  }
  private mirrored(w: number, h: number) {
    const gl = this.gl;
    let t = this.target;
    if (t && t.w === w && t.h === h) return t;
    if (t) {
      gl.deleteFramebuffer(t.fb);
      gl.deleteTexture(t.tex);
      gl.deleteRenderbuffer(t.depth);
    }
    t = { fb: gl.createFramebuffer()!, tex: gl.createTexture()!, depth: gl.createRenderbuffer()!, w, h };
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth);
    this.target = t;
    return t;
  }

  draw(o: {
    pose: Pose;
    face: Face;
    camera: Camera;
    page: { w: number; h: number };
    win: Window2D;
    probes: [number, number, number];
    seen: number;
  }): void {
    if (!this.ready) return;
    const gl = this.gl,
      { pose: p, face: f, camera: c, win: v, page } = o;
    if (this.canvas.width !== v.w || this.canvas.height !== v.h) {
      this.canvas.width = v.w;
      this.canvas.height = v.h;
    }
    const root = place(p.x, p.y, 0, 0, 0, p.yaw),
      body = mul(root, place(0, 0, p.bob, p.roll, p.lean, 0)),
      head = mul(body, place(0, 0, model.neck, ...p.head)),
      bent = mul(head, place(0, 0, -model.neck));
    const list: Array<[string, M4, M4]> = [
      ['body', body, bent],
      ['head', head, head],
      ...model.wheels.map(([x, y, z, right], i): [string, M4, M4] => {
        const m = mul(
          mul(mul(root, place(x!, y!, z!)), place(0, 0, 0, 0, p.wheels[i]!, 0)),
          mul(place(0, 0, 0, Math.PI / 2), scaled(model.size)),
        );
        return [right ? 'wa' : 'wb', m, m];
      }),
    ];
    const d = [p.x - c.eye[0]!, p.y - c.eye[1]!, -c.eye[2]!],
      dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!,
      z = dot(d, c.F),
      foot = (page.h / 2 + c.sh - (c.f * dot(d, c.U)) / z) * v.s + v.y,
      metre = (c.f / z) * v.s;
    const t = this.mirrored(v.w, v.h);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    const bodies = (flip: number) => {
      const P = this.body;
      gl.useProgram(P);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.light);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.table);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.u(P, 'light'), 0);
      gl.uniform1i(this.u(P, 'table'), 1);
      this.camera(P, c, v, page);
      gl.uniform1f(this.u(P, 'flip'), flip);
      gl.uniform1f(this.u(P, 'yaw'), p.yaw);
      gl.uniform1f(this.u(P, 'tail'), 1);
      gl.uniform1f(this.u(P, 'seen'), 1);
      gl.uniform3fv(this.u(P, 'probes'), o.probes);
      gl.uniform4f(this.u(P, 'look'), f.x, f.y, f.open, 0);
      gl.uniform4f(this.u(P, 'mood'), f.smile, f.wait, f.doubt, f.talk);
      gl.uniform1f(this.u(P, 'clock'), f.t);
      for (const [n, m, b] of list) {
        const g = this.parts.get(n)!;
        gl.uniform1f(this.u(P, 'scale'), g.scale);
        gl.uniformMatrix4fv(this.u(P, 'model'), false, m);
        gl.uniformMatrix4fv(this.u(P, 'bent'), false, b);
        gl.bindVertexArray(g.vao);
        gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
      }
    };
    gl.viewport(0, 0, v.w, v.h);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bodies(-1);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.quad);
    gl.useProgram(this.floor);
    this.camera(this.floor, c, v, page);
    gl.uniform3f(this.u(this.floor, 'at'), p.x, p.y, 0);
    gl.uniform1f(this.u(this.floor, 'yaw'), p.yaw);
    gl.uniform1f(this.u(this.floor, 'seen'), 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.useProgram(this.mirror);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.uniform1i(this.u(this.mirror, 'picture'), 0);
    gl.uniform2f(this.u(this.mirror, 'size'), v.w, v.h);
    gl.uniform1f(this.u(this.mirror, 'foot'), foot);
    gl.uniform1f(this.u(this.mirror, 'metre'), metre);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    bodies(1);
    gl.bindVertexArray(null);
    this.canvas.style.opacity = String(o.seen);
  }
}
