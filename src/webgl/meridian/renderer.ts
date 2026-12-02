import { FRAGMENT, VERTEX } from './shaders';

export interface HeroTextures {
  dark: ImageBitmap;
  lit: ImageBitmap;
  depth: ImageBitmap;
  mask: ImageBitmap;
}

export interface Uniforms {
  sweep: number;
  reveal: number;
  idle: number;
  pointer: [number, number];
}

export const IMAGE_SIZE: [number, number] = [1920, 1080];
export const FOCAL: [number, number] = [0.702, 0.535];

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`shader compile failed: ${log}`);
  }
  return sh;
}

/** Minimal WebGL2 renderer: one fullscreen triangle, four textures, on-demand drawing (no internal RAF). */
export class MeridianRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private textures: WebGLTexture[] = [];
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private disposed = false;
  readonly u: Uniforms = { sweep: 0, reveal: 0, idle: 0, pointer: [0.7, 0.5] };

  constructor(readonly canvas: HTMLCanvasElement, tex: HeroTextures) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2 unavailable');
    this.gl = gl;
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`link failed: ${gl.getProgramInfoLog(prog)}`);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.program = prog;
    this.vao = gl.createVertexArray()!;
    gl.useProgram(prog);
    for (const n of ['uDark', 'uLit', 'uDepth', 'uMask', 'uViewport', 'uImage', 'uFocal', 'uSweep', 'uReveal', 'uIdle', 'uPointer', 'uK', 'uWidth']) {
      this.loc[n] = gl.getUniformLocation(prog, n);
    }
    [tex.dark, tex.lit, tex.depth, tex.mask].forEach((bmp, i) => this.upload(bmp, i));
    gl.uniform1i(this.loc.uDark!, 0);
    gl.uniform1i(this.loc.uLit!, 1);
    gl.uniform1i(this.loc.uDepth!, 2);
    gl.uniform1i(this.loc.uMask!, 3);
    gl.uniform2f(this.loc.uImage!, IMAGE_SIZE[0], IMAGE_SIZE[1]);
    gl.uniform2f(this.loc.uFocal!, FOCAL[0], FOCAL[1]);
    gl.uniform1f(this.loc.uK!, 6.0);
    gl.uniform1f(this.loc.uWidth!, 0.085);
  }

  private upload(bmp: ImageBitmap, unit: number) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.push(t);
  }

  resize(cssW: number, cssH: number, dprCap = 1.75) {
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  draw() {
    if (this.disposed) return;
    const gl = this.gl;
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(this.loc.uViewport!, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.loc.uSweep!, this.u.sweep);
    gl.uniform1f(this.loc.uReveal!, this.u.reveal);
    gl.uniform1f(this.loc.uIdle!, this.u.idle);
    gl.uniform2f(this.loc.uPointer!, this.u.pointer[0], this.u.pointer[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Releases textures and the context (WEBGL_lose_context) so the hero costs nothing after chapter 2. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    for (const t of this.textures) gl.deleteTexture(t);
    this.textures = [];
    gl.deleteProgram(this.program);
    gl.deleteVertexArray(this.vao);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** Fetches + decodes the four hero textures. Rejects on any failure or when `timeoutMs` elapses. */
export async function loadHeroTextures(urls: { dark: string; lit: string; depth: string; mask: string }, timeoutMs: number, signal?: AbortSignal): Promise<HeroTextures> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new DOMException('timeout', 'TimeoutError')), timeoutMs);
  signal?.addEventListener('abort', () => ctl.abort());
  try {
    const get = async (u: string) => {
      const res = await fetch(u, { signal: ctl.signal });
      if (!res.ok) throw new Error(`${u} ${res.status}`);
      return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    };
    const [dark, lit, depth, mask] = await Promise.all([get(urls.dark), get(urls.lit), get(urls.depth), get(urls.mask)]);
    return { dark, lit, depth, mask };
  } finally {
    clearTimeout(timer);
  }
}
