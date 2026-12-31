import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Renderer, Triangle, Program, Mesh, Texture } from 'ogl';
import { gsap } from 'gsap';
import './MorphSlider.css';

export type MorphTransition = 'melt' | 'ripple' | 'shear' | 'swirl';

export interface MorphSliderItem {
  image: string;
  caption?: string;
  focusY?: number;
}

export interface MorphSliderProps extends React.HTMLAttributes<HTMLDivElement> {
  items: MorphSliderItem[];
  startIndex?: number;
  transition?: MorphTransition;
  duration?: number;
  ease?: string;
  intensity?: number;
  scale?: number;
  aberration?: number;
  drift?: number;
  autoplay?: boolean;
  autoplayDelay?: number;
  pauseOnHover?: boolean;
  loop?: boolean;
  radius?: number;
  overlayColor?: string;
  overlayOpacity?: number;
  backgroundColor?: string;
  showCaptions?: boolean;
  showControls?: boolean;
  showIndicators?: boolean;
  interactiveDrag?: boolean;
  activeIndex?: number;
  dprCap?: number;
  onIndexChange?: (index: number) => void;
}

const TRANSITIONS: Record<MorphTransition, number> = {
  melt: 0,
  ripple: 1,
  shear: 2,
  swirl: 3,
};

const vertexShader = `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShader = `
precision highp float;
uniform sampler2D tCurrent;
uniform sampler2D tNext;
uniform vec2 uResolution;
uniform vec2 uCurrentSize;
uniform vec2 uNextSize;
uniform float uCurrentFocusY;
uniform float uNextFocusY;
uniform float uProgress;
uniform float uDir;
uniform int uMode;
uniform float uIntensity;
uniform float uScale;
uniform float uAberration;
uniform float uDrift;
uniform float uTime;
uniform float uReduce;
uniform vec2 uPointer;
uniform vec3 uOverlay;
uniform float uOverlayOpacity;
varying vec2 vUv;

const float PI = 3.14159265359;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}

mat2 rot(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

vec2 coverUV(vec2 uv, vec2 res, vec2 img, float focusY) {
  float rA = res.x / max(res.y, 1.0);
  float iA = img.x / max(img.y, 1.0);
  vec2 s = vec2(1.0);
  float ratio = rA / max(iA, 0.0001);
  if (ratio > 1.0) {
    s.y = 1.0 / ratio;
  } else {
    s.x = ratio;
  }
  float maxShiftY = max(0.0, (1.0 - s.y) * 0.5);
  float shiftY = clamp((focusY - 0.5) * (1.0 - s.y), -maxShiftY, maxShiftY);
  vec2 outUv = (uv - 0.5) * s + 0.5 + vec2(0.0, shiftY);
  return clamp(outUv, 0.001, 0.999);
}

void main() {
  float p = clamp(uProgress, 0.0, 1.0);
  float env = sin(p * PI);
  vec2 uv = vUv;
  uv += vec2(sin(uTime * 0.25 + uv.y * 4.0), cos(uTime * 0.22 + uv.x * 4.0)) * uDrift * 0.008;
  uv = (uv - 0.5) * (1.0 - uDrift * 0.02 * sin(uTime * 0.4)) + 0.5;

  vec2 uvC = uv;
  vec2 uvN = uv;
  float m = smoothstep(0.0, 1.0, p);

  if (uReduce < 0.5) {
    if (uMode == 3) {
      vec2 c = uv - 0.5;
      float r = length(c);
      float ang = env * uIntensity * 3.5 * (1.0 - r);
      uvC = rot(ang) * c + 0.5;
      uvN = rot(-ang) * c + 0.5;
      m = smoothstep(0.0, 1.0, p);
    } else if (uMode == 1) {
      float d = distance(uv, uPointer);
      float ring = p * 1.6;
      float wave = sin((d - ring) * 30.0) * env;
      vec2 dir = normalize(uv - uPointer + 1e-4);
      vec2 disp = dir * wave * uIntensity * 0.25;
      uvC = uv + disp;
      uvN = uv + disp * 0.6;
      m = 1.0 - smoothstep(ring - 0.03, ring + 0.03, d);
    } else if (uMode == 2) {
      float slices = 14.0;
      float row = floor(uv.y * slices);
      float rnd = hash11(row);
      vec2 disp = vec2((rnd - 0.5) * env * uIntensity * 0.6, 0.0);
      uvC = uv + disp;
      uvN = uv + disp;
      float localX = uDir > 0.0 ? uv.x : 1.0 - uv.x;
      float th = p * 1.5 - 0.25 + (rnd - 0.5) * 0.25;
      m = 1.0 - smoothstep(th - 0.06, th + 0.06, localX);
    } else {
      float nn = fbm(uv * uScale + uTime * 0.03);
      float warp = fbm(uv * uScale * 1.7 - uTime * 0.02);
      vec2 g = vec2(nn, warp) - 0.5;
      uvC = uv + g * uIntensity * 0.5 * p;
      uvN = uv - g * uIntensity * 0.5 * (1.0 - p);
      m = smoothstep(nn - 0.15, nn + 0.15, p);
    }
  }

  vec2 sC = coverUV(uvC, uResolution, uCurrentSize, uCurrentFocusY);
  vec2 sN = coverUV(uvN, uResolution, uNextSize, uNextFocusY);
  float ca = uReduce < 0.5 ? uAberration * env * 0.03 : 0.0;

  vec3 colC = vec3(
    texture2D(tCurrent, clamp(sC + vec2(ca, 0.0), 0.001, 0.999)).r,
    texture2D(tCurrent, sC).g,
    texture2D(tCurrent, clamp(sC - vec2(ca, 0.0), 0.001, 0.999)).b
  );
  vec3 colN = vec3(
    texture2D(tNext, clamp(sN + vec2(ca, 0.0), 0.001, 0.999)).r,
    texture2D(tNext, sN).g,
    texture2D(tNext, clamp(sN - vec2(ca, 0.0), 0.001, 0.999)).b
  );

  vec3 col = mix(colC, colN, m);
  float vig = smoothstep(1.25, 0.25, length(uv - 0.5));
  col = mix(col, uOverlay, (1.0 - vig) * uOverlayOpacity);
  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  let h = (hex || '#f6eef4').replace('#', '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function makeFallbackTexture(gl: Renderer['gl'], rgb: [number, number, number]): Texture {
  const size = 4;
  const data = new Uint8Array(size * size * 4);
  const r = Math.round(rgb[0] * 255);
  const g = Math.round(rgb[1] * 255);
  const b = Math.round(rgb[2] * 255);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return new Texture(gl, { image: data, width: size, height: size, generateMipmaps: false });
}

interface EngineOptions {
  transition: MorphTransition;
  duration: number;
  ease: string;
  intensity: number;
  scale: number;
  aberration: number;
  drift: number;
  overlayColor: string;
  overlayOpacity: number;
  loop: boolean;
}

class MorphEngine {
  container: HTMLElement;
  items: MorphSliderItem[];
  getOptions: () => EngineOptions;
  onIndexChange?: (index: number) => void;
  reducedMotion: boolean;
  current: number;
  animating = false;
  dragging = false;
  dragDir = 0;
  shownIndex: number;
  tween: gsap.core.Tween | null = null;
  renderer: Renderer;
  gl: Renderer['gl'];
  canvas: HTMLCanvasElement;
  geometry: Triangle;
  textures: Texture[];
  sizes: [number, number][];
  focusYs: number[];
  program: Program;
  mesh: Mesh;
  resizeObserver: ResizeObserver;
  raf = 0;
  destroyed = false;
  loadingImages: HTMLImageElement[] = [];
  boundContextLost: (e: Event) => void;
  boundLoop: (t: number) => void;

  constructor(
    container: HTMLElement,
    params: {
      items: MorphSliderItem[];
      startIndex: number;
      reducedMotion: boolean;
      backgroundColor: string;
      getOptions: () => EngineOptions;
      onIndexChange?: (index: number) => void;
      dprCap: number;
    }
  ) {
    this.container = container;
    this.items = params.items;
    this.getOptions = params.getOptions;
    this.onIndexChange = params.onIndexChange;
    this.reducedMotion = params.reducedMotion;
    this.current = params.startIndex;
    this.shownIndex = params.startIndex;

    const bgRgb = hexToRgb(params.backgroundColor);
    this.renderer = new Renderer({
      alpha: false,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, params.dprCap),
    });
    this.gl = this.renderer.gl;
    this.gl.clearColor(bgRgb[0], bgRgb[1], bgRgb[2], 1);
    this.canvas = this.gl.canvas;
    this.canvas.className = 'morph-slider-canvas';
    container.appendChild(this.canvas);

    this.geometry = new Triangle(this.gl);
    this.textures = this.items.map(() => makeFallbackTexture(this.gl, bgRgb));
    this.sizes = this.items.map(() => [1, 1]);
    this.focusYs = this.items.map((item) => item.focusY ?? 0.5);

    const opts = this.getOptions();
    this.program = new Program(this.gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        tCurrent: { value: this.textures[this.current] },
        tNext: { value: this.textures[this.current] },
        uResolution: { value: [1, 1] },
        uCurrentSize: { value: this.sizes[this.current] },
        uNextSize: { value: this.sizes[this.current] },
        uCurrentFocusY: { value: this.focusYs[this.current] },
        uNextFocusY: { value: this.focusYs[this.current] },
        uProgress: { value: 0 },
        uDir: { value: 1 },
        uMode: { value: TRANSITIONS[opts.transition] ?? 0 },
        uIntensity: { value: opts.intensity },
        uScale: { value: opts.scale },
        uAberration: { value: opts.aberration },
        uDrift: { value: opts.drift },
        uTime: { value: 0 },
        uReduce: { value: params.reducedMotion ? 1 : 0 },
        uPointer: { value: [0.5, 0.5] },
        uOverlay: { value: hexToRgb(opts.overlayColor) },
        uOverlayOpacity: { value: opts.overlayOpacity },
      },
    });

    this.mesh = new Mesh(this.gl, { geometry: this.geometry, program: this.program });
    this.boundContextLost = this.onContextLost.bind(this);
    this.canvas.addEventListener('webglcontextlost', this.boundContextLost, false);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.loadTextures();
    this.boundLoop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  loadTextures() {
    this.items.forEach((item, index) => {
      const img = new Image();
      this.loadingImages.push(img);
      if (/^https?:\/\//i.test(item.image)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (this.destroyed) return;
        const texture = new Texture(this.gl, { generateMipmaps: false });
        texture.image = img;
        this.textures[index] = texture;
        this.sizes[index] = [img.naturalWidth || 1, img.naturalHeight || 1];
        if (index === this.current) {
          this.program.uniforms.tCurrent.value = texture;
          this.program.uniforms.uCurrentSize.value = this.sizes[index];
          this.program.uniforms.uCurrentFocusY.value = this.focusYs[index];
        }
      };
      img.onerror = () => {};
      img.src = item.image;
    });
  }

  resize() {
    if (this.destroyed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    this.renderer.setSize(w, h);
    this.program.uniforms.uResolution.value = [this.gl.canvas.width, this.gl.canvas.height];
    this.renderer.render({ scene: this.mesh });
  }

  syncOptions() {
    const opts = this.getOptions();
    this.program.uniforms.uMode.value = TRANSITIONS[opts.transition] ?? 0;
    this.program.uniforms.uIntensity.value = opts.intensity;
    this.program.uniforms.uScale.value = opts.scale;
    this.program.uniforms.uAberration.value = opts.aberration;
    this.program.uniforms.uDrift.value = opts.drift;
    this.program.uniforms.uOverlay.value = hexToRgb(opts.overlayColor);
    this.program.uniforms.uOverlayOpacity.value = opts.overlayOpacity;
  }

  loop(t: number) {
    if (this.destroyed) return;
    this.program.uniforms.uTime.value = t * 0.001;
    if (!this.dragging && !this.animating) this.syncOptions();
    this.renderer.render({ scene: this.mesh });
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  wrap(i: number) {
    const n = this.items.length;
    return ((i % n) + n) % n;
  }

  prepareNext(dir: number) {
    const target = this.wrap(this.current + dir);
    this.program.uniforms.tCurrent.value = this.textures[this.current];
    this.program.uniforms.uCurrentSize.value = this.sizes[this.current];
    this.program.uniforms.uCurrentFocusY.value = this.focusYs[this.current];
    this.program.uniforms.tNext.value = this.textures[target];
    this.program.uniforms.uNextSize.value = this.sizes[target];
    this.program.uniforms.uNextFocusY.value = this.focusYs[target];
    this.program.uniforms.uDir.value = dir;
    return target;
  }

  goTo(dir: number) {
    if (this.animating || this.dragging || this.items.length < 2) return;
    const opts = this.getOptions();
    if (!opts.loop) {
      const raw = this.current + dir;
      if (raw < 0 || raw > this.items.length - 1) return;
    }
    this.syncOptions();
    const target = this.prepareNext(dir);
    this.animating = true;
    this.announce(target);
    const duration = this.reducedMotion ? Math.min(opts.duration, 0.4) : opts.duration;
    this.tween = gsap.fromTo(
      this.program.uniforms.uProgress,
      { value: 0 },
      {
        value: 1,
        duration,
        ease: opts.ease,
        onComplete: () => this.commit(target),
      }
    );
  }

  announce(index: number) {
    if (index === this.shownIndex) return;
    this.shownIndex = index;
    if (this.onIndexChange) this.onIndexChange(index);
  }

  commit(target: number) {
    this.current = target;
    this.program.uniforms.tCurrent.value = this.textures[target];
    this.program.uniforms.uCurrentSize.value = this.sizes[target];
    this.program.uniforms.uCurrentFocusY.value = this.focusYs[target];
    this.program.uniforms.uProgress.value = 0;
    this.animating = false;
    this.tween = null;
    this.announce(target);
  }

  goToIndex(targetIndex: number) {
    if (this.items.length < 2) return;
    const clamped = Math.max(0, Math.min(this.items.length - 1, targetIndex));
    if (clamped === this.shownIndex && !this.animating) return;
    if (this.tween) {
      this.tween.kill();
      this.tween = null;
      this.commit(this.shownIndex);
    }
    if (clamped === this.current) return;
    this.syncOptions();
    this.program.uniforms.uDir.value = clamped > this.current ? 1 : -1;
    this.program.uniforms.tNext.value = this.textures[clamped];
    this.program.uniforms.uNextSize.value = this.sizes[clamped];
    this.program.uniforms.uNextFocusY.value = this.focusYs[clamped];
    this.animating = true;
    this.announce(clamped);
    const opts = this.getOptions();
    const duration = this.reducedMotion ? Math.min(opts.duration, 0.35) : opts.duration;
    this.tween = gsap.fromTo(
      this.program.uniforms.uProgress,
      { value: 0 },
      {
        value: 1,
        duration,
        ease: opts.ease,
        onComplete: () => this.commit(clamped),
      }
    );
  }

  next() {
    this.goTo(1);
  }

  prev() {
    this.goTo(-1);
  }

  setPointer(x: number, y: number) {
    this.program.uniforms.uPointer.value = [x, y];
  }

  beginDrag() {
    if (this.animating || this.items.length < 2) return false;
    this.dragging = true;
    this.dragDir = 0;
    this.syncOptions();
    return true;
  }

  drag(ndx: number) {
    if (!this.dragging) return;
    const opts = this.getOptions();
    const dir = ndx < 0 ? 1 : -1;
    if (!opts.loop) {
      const raw = this.current + dir;
      if (raw < 0 || raw > this.items.length - 1) {
        this.program.uniforms.uProgress.value = 0;
        return;
      }
    }
    if (dir !== this.dragDir) {
      this.dragDir = dir;
      this.prepareNext(dir);
    }
    const progress = Math.min(Math.abs(ndx), 1);
    this.program.uniforms.uProgress.value = progress;
    this.announce(progress > 0.5 ? this.wrap(this.current + dir) : this.current);
  }

  endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    const p = this.program.uniforms.uProgress.value;
    if (this.dragDir === 0) return;
    const target = this.wrap(this.current + this.dragDir);
    const duration = this.reducedMotion ? 0.3 : 0.5;
    this.animating = true;
    if (p > 0.4) {
      this.announce(target);
      this.tween = gsap.to(this.program.uniforms.uProgress, {
        value: 1,
        duration,
        ease: 'power2.out',
        onComplete: () => this.commit(target),
      });
    } else {
      this.announce(this.current);
      this.tween = gsap.to(this.program.uniforms.uProgress, {
        value: 0,
        duration,
        ease: 'power2.out',
        onComplete: () => {
          this.animating = false;
          this.tween = null;
        },
      });
    }
  }

  onContextLost(e: Event) {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.loadingImages.forEach((img) => {
      img.onload = null;
      img.onerror = null;
    });
    this.loadingImages = [];
    if (this.tween) this.tween.kill();
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.boundContextLost);
    this.textures.forEach((tex) => {
      if (tex && tex.texture) this.gl.deleteTexture(tex.texture);
    });
    if (this.program && this.program.program) this.gl.deleteProgram(this.program.program);
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}

export const MorphSlider: React.FC<MorphSliderProps> = ({
  items,
  startIndex = 0,
  transition = 'melt',
  duration = 1.1,
  ease = 'power2.inOut',
  intensity = 0.55,
  scale = 2.4,
  aberration = 0.35,
  drift = 0.4,
  autoplay = false,
  autoplayDelay = 5,
  pauseOnHover = false,
  loop = true,
  radius = 0,
  overlayColor = '#000000',
  overlayOpacity = 0.08,
  backgroundColor = '#f6eef4',
  showCaptions = false,
  showControls = false,
  showIndicators = false,
  interactiveDrag = true,
  activeIndex,
  dprCap = 1.25,
  onIndexChange,
  className = '',
  style,
  ...props
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MorphEngine | null>(null);
  const [index, setIndex] = useState(startIndex);
  const [hovering, setHovering] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const optsRef = useRef<EngineOptions>({
    transition,
    duration,
    ease,
    intensity,
    scale,
    aberration,
    drift,
    overlayColor,
    overlayOpacity,
    loop,
  });
  optsRef.current = {
    transition,
    duration,
    ease,
    intensity,
    scale,
    aberration,
    drift,
    overlayColor,
    overlayOpacity,
    loop,
  };

  const handleIndexUpdate = useCallback(
    (nextIdx: number) => {
      setIndex(nextIdx);
      onIndexChange?.(nextIdx);
    },
    [onIndexChange]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || items.length === 0) return undefined;

    try {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const engine = new MorphEngine(container, {
        items,
        startIndex,
        reducedMotion,
        backgroundColor,
        dprCap,
        getOptions: () => optsRef.current,
        onIndexChange: handleIndexUpdate,
      });
      engineRef.current = engine;
      setWebglFailed(false);
      setIndex(startIndex);
      return () => {
        engine.destroy();
        engineRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [items, startIndex, backgroundColor, dprCap, handleIndexUpdate]);

  useEffect(() => {
    if (activeIndex === undefined) return;
    if (webglFailed) {
      setIndex(activeIndex);
      return;
    }
    engineRef.current?.goToIndex(activeIndex);
  }, [activeIndex, webglFailed]);

  const handleNext = useCallback(() => {
    if (webglFailed) {
      setIndex((prev) => (prev + 1) % Math.max(items.length, 1));
      return;
    }
    engineRef.current?.next();
  }, [webglFailed, items.length]);

  const handlePrev = useCallback(() => {
    if (webglFailed) {
      setIndex((prev) => (prev - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1));
      return;
    }
    engineRef.current?.prev();
  }, [webglFailed, items.length]);

  useEffect(() => {
    if (!autoplay || (pauseOnHover && hovering) || items.length < 2) return undefined;
    const id = window.setTimeout(() => {
      handleNext();
    }, Math.max(autoplayDelay, 1) * 1000);
    return () => window.clearTimeout(id);
  }, [autoplay, autoplayDelay, pauseOnHover, hovering, index, items.length, handleNext]);

  useEffect(() => {
    if (!interactiveDrag) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;
    let startX = 0;
    let width = 1;
    let active = false;

    const onDown = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      width = rect.width || 1;
      startX = e.clientX;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      engineRef.current?.setPointer(px, 1 - py);
      active = engineRef.current?.beginDrag() ?? false;
      if (active && el.setPointerCapture) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore unsupported pointer capture
        }
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!active) return;
      const ndx = (e.clientX - startX) / width;
      engineRef.current?.drag(ndx);
    };
    const onUp = () => {
      if (!active) return;
      active = false;
      engineRef.current?.endDrag();
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [interactiveDrag]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactiveDrag) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    },
    [interactiveDrag, handleNext, handlePrev]
  );

  const hasCaptions = items.some((item) => item.caption);

  return (
    <div
      className={`morph-slider ${className}`.trim()}
      style={{
        borderRadius: `${radius}px`,
        background: backgroundColor,
        ['--ms-swap' as string]: `${(duration * 0.66).toFixed(3)}s`,
        ['--ms-dot' as string]: `${(duration * 0.45).toFixed(3)}s`,
        ...style,
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      {...props}
    >
      <div
        ref={containerRef}
        className={`morph-slider-stage ${interactiveDrag ? 'is-draggable' : ''}`}
        role="group"
        aria-roledescription="carousel"
        aria-label="封面背景图"
        tabIndex={interactiveDrag ? 0 : -1}
        onKeyDown={onKeyDown}
      >
        {webglFailed &&
          items.map((item, i) => (
            <img
              key={item.image}
              src={item.image}
              alt=""
              decoding="async"
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable={false}
              className={`morph-slider-fallback ${i === index ? 'is-active' : ''}`}
              style={{
                objectPosition: `50% ${Math.round((1 - (item.focusY ?? 0.5)) * 100)}%`,
              }}
            />
          ))}
      </div>

      {showCaptions && hasCaptions && (
        <div className="morph-slider-caption" aria-live="polite">
          {items.map((item, i) =>
            item.caption ? (
              <span
                key={i}
                aria-hidden={i === index ? undefined : true}
                className={`morph-slider-caption-text ${i === index ? 'is-active' : ''}`}
              >
                {item.caption}
              </span>
            ) : null
          )}
        </div>
      )}

      {showControls && (
        <div className="morph-slider-controls">
          <button
            type="button"
            className="morph-slider-btn"
            aria-label="Previous slide"
            onClick={handlePrev}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="morph-slider-btn"
            aria-label="Next slide"
            onClick={handleNext}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M9 5l7 7-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}

      {showIndicators && (
        <div className="morph-slider-indicators" role="tablist" aria-label="Slides">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Go to slide ${i + 1}`}
              className={`morph-slider-dot ${i === index ? 'is-active' : ''}`}
              onClick={() => {
                const engine = engineRef.current;
                if (!engine || i === index) return;
                engine.goTo(i > index ? 1 : -1);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MorphSlider;
