import { BLUR_FS, COMMON, COMPOSITE_FS, SCENE_MAIN, VERT } from './glsl';
import { STYLE_BY_ID, type StyleId } from './styles';
import { hexToRgb, type LoopParams } from './types';

interface Prog {
  prog: WebGLProgram;
  loc: Map<string, WebGLUniformLocation | null>;
}
interface Target {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
}

export interface FrameInfo {
  phase: number; // 0..1
  frame: number; // índice de cuadro (para el grano)
  logoColor: string; // tinte del logo
}

/** Dibuja un loop en un canvas con WebGL2. Todo depende de la fase 0..1. */
export class LoopRenderer {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  private gl: WebGL2RenderingContext;
  private progs = new Map<string, Prog>();
  private vao: WebGLVertexArrayObject;
  private targets: Target[] = [];
  private tw = 0;
  private th = 0;
  private half: boolean;
  private logoTex: WebGLTexture | null = null;
  private logoAspect = 1;

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas, opts: { preserve?: boolean } = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      preserveDrawingBuffer: !!opts.preserve,
      powerPreference: 'high-performance',
    }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('Este navegador no soporta WebGL2.');
    this.gl = gl;
    this.half = !!gl.getExtension('EXT_color_buffer_float');
    this.vao = gl.createVertexArray()!;
  }

  setSize(w: number, h: number) {
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  setLogo(img: TexImageSource | null, aspect = 1) {
    const gl = this.gl;
    if (this.logoTex) gl.deleteTexture(this.logoTex);
    this.logoTex = null;
    if (!img) return;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.logoTex = tex;
    this.logoAspect = aspect;
  }

  private compile(type: number, src: string) {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      console.error(log, src);
      throw new Error('Error de shader: ' + log);
    }
    return sh;
  }

  private program(key: string, fs: string): Prog {
    const hit = this.progs.get(key);
    if (hit) return hit;
    const gl = this.gl;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, this.compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, this.compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    const p = { prog, loc: new Map() };
    this.progs.set(key, p);
    return p;
  }

  private sceneProgram(style: StyleId) {
    return this.program('s:' + style, COMMON + STYLE_BY_ID[style].glsl + SCENE_MAIN);
  }

  private u(p: Prog, name: string) {
    if (!p.loc.has(name)) p.loc.set(name, this.gl.getUniformLocation(p.prog, name));
    return p.loc.get(name)!;
  }

  private ensureTargets(w: number, h: number) {
    if (this.tw === w && this.th === h && this.targets.length) return;
    const gl = this.gl;
    for (const t of this.targets) {
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    this.targets = [];
    for (let i = 0; i < 2; i++) {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.targets.push({ tex, fb });
    }
    this.tw = w;
    this.th = h;
  }

  private draw(target: WebGLFramebuffer | null, w: number, h: number) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, w, h);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(params: LoopParams, info: FrameInfo) {
    const gl = this.gl;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.ensureTargets(W, H);
    const calm = params.lyrics.enabled ? params.lyrics.calm : 0;
    const k = (params.speed * params.duration) / 15;
    const cycles = Math.max(1, Math.round(k));
    const amp = Math.min(1.5, Math.max(0.15, k / cycles)) * (1 - 0.5 * calm);
    const R = 0.45 * k * (1 - 0.6 * calm);

    // 1) escena
    const sp = this.sceneProgram(params.style);
    gl.useProgram(sp.prog);
    gl.uniform2f(this.u(sp, 'uRes'), W, H);
    gl.uniform1f(this.u(sp, 'uPhase'), info.phase);
    gl.uniform1f(this.u(sp, 'uR'), R);
    gl.uniform1f(this.u(sp, 'uCycles'), cycles);
    gl.uniform1f(this.u(sp, 'uAmp'), amp);
    const cols = new Float32Array(15);
    for (let i = 0; i < 5; i++) cols.set(hexToRgb(params.colors[i] || '#000000'), i * 3);
    gl.uniform3fv(this.u(sp, 'uC'), cols);
    gl.uniform1f(this.u(sp, 'uIntensity'), params.intensity * (1 - 0.4 * calm));
    gl.uniform1f(this.u(sp, 'uScale'), params.scale);
    gl.uniform1f(this.u(sp, 'uSeed'), params.seed);
    gl.uniform1f(this.u(sp, 'uFrame'), info.frame);
    this.draw(this.targets[0].fb, W, H);

    // 2) desenfoque gaussiano separable (radio independiente de la resolución)
    const blur = Math.min(1, params.blur + calm * 0.35);
    const radiusPx = blur * 46 * (H / 1080);
    let src = this.targets[0];
    if (radiusPx > 0.5) {
      const bp = this.program('blur', BLUR_FS);
      gl.useProgram(bp.prog);
      gl.uniform2f(this.u(bp, 'uRes'), W, H);
      gl.uniform1i(this.u(bp, 'uTex'), 0);
      gl.activeTexture(gl.TEXTURE0);
      const passes = radiusPx > 18 ? 2 : 1;
      const step = radiusPx / 3.23 / passes;
      for (let i = 0; i < passes; i++) {
        gl.bindTexture(gl.TEXTURE_2D, this.targets[0].tex);
        gl.uniform2f(this.u(bp, 'uDir'), step / W, 0);
        this.draw(this.targets[1].fb, W, H);
        gl.bindTexture(gl.TEXTURE_2D, this.targets[1].tex);
        gl.uniform2f(this.u(bp, 'uDir'), 0, step / H);
        this.draw(this.targets[0].fb, W, H);
      }
      src = this.targets[0];
    }

    // 3) composición: brillo, modo letras, viñeta, logo, grano
    const cp = this.program('comp', COMPOSITE_FS);
    gl.useProgram(cp.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(this.u(cp, 'uScene'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.logoTex);
    gl.uniform1i(this.u(cp, 'uLogo'), 1);
    gl.uniform2f(this.u(cp, 'uRes'), W, H);
    gl.uniform1f(this.u(cp, 'uPhase'), info.phase);
    gl.uniform1f(this.u(cp, 'uFrame'), info.frame);
    gl.uniform1f(this.u(cp, 'uBrightness'), params.brightness);
    gl.uniform1f(this.u(cp, 'uVignette'), params.vignette);
    gl.uniform1f(this.u(cp, 'uGrain'), params.grain);
    gl.uniform1f(this.u(cp, 'uCalm'), calm);
    const logoOn = params.logo.enabled && !!this.logoTex;
    gl.uniform1f(this.u(cp, 'uLogoOn'), logoOn ? 1 : 0);
    gl.uniform1f(this.u(cp, 'uLogoSize'), params.logo.size);
    gl.uniform1f(this.u(cp, 'uLogoGlow'), params.logo.glow);
    gl.uniform1f(this.u(cp, 'uLogoAspect'), this.logoAspect);
    gl.uniform1f(this.u(cp, 'uLogoTintOn'), params.logo.tint === 'original' ? 0 : 1);
    gl.uniform3fv(this.u(cp, 'uLogoTint'), params.logo.tint === 'blanco' ? [1, 1, 1] : hexToRgb(info.logoColor));
    gl.uniform3fv(this.u(cp, 'uGlowColor'), hexToRgb(params.colors[3] || '#ffffff'));
    this.draw(null, W, H);
  }

  dispose() {
    const ext = this.gl.getExtension('WEBGL_lose_context');
    ext?.loseContext();
  }
}
