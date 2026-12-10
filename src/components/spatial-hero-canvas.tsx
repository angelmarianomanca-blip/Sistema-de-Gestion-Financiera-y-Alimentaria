"use client";

import * as React from "react";

interface SpatialHeroCanvasProps {
  scenes: readonly string[];
  progressRef: React.MutableRefObject<number>;
  currentStop: number;
  continuousIndex: number;
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Fragment shader inspirado en Biblioteca Personal:
// depth-map parallax + quintic portal-wave transition + mouse parallax + golden dust motes + film grain
const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 v_uv;

uniform sampler2D u_texA;
uniform sampler2D u_texB;
uniform sampler2D u_depthA;
uniform sampler2D u_depthB;
uniform float u_mix;
uniform float u_localZoom;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_res;
uniform vec2 u_imgAspect;

float quintic(float t) {
  float c = clamp(t, 0.0, 1.0);
  return c * c * c * (c * (6.0 * c - 15.0) + 10.0);
}

vec2 coverUv(vec2 uv, float screenRatio, float imgRatio) {
  vec2 res = uv - 0.5;
  if (screenRatio > imgRatio) {
    res.y *= imgRatio / screenRatio;
  } else {
    res.x *= screenRatio / imgRatio;
  }
  return res + 0.5;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float screenRatio = u_res.x / max(u_res.y, 1.0);
  vec2 baseUv = coverUv(v_uv, screenRatio, u_imgAspect.x);
  vec2 center = vec2(0.54, 0.48);

  float m = quintic(u_mix);

  // Depth samples
  float dA = texture2D(u_depthA, clamp(baseUv, 0.0, 1.0)).r;
  float dB = texture2D(u_depthB, clamp(baseUv, 0.0, 1.0)).r;

  // Forward camera push + depth-weighted mouse parallax
  float zoomA = 1.0 + u_localZoom * (0.07 + dA * 0.10) + m * (0.14 + dA * 0.15);
  float zoomB = 0.88 - (1.0 - m) * (0.08 + dB * 0.07) + m * 0.12;

  vec2 uvA = (baseUv - center) / zoomA + center + u_mouse * (0.011 + dA * 0.017);
  vec2 uvB = (baseUv - center) / zoomB + center + u_mouse * (0.011 + dB * 0.017);

  vec3 colA = texture2D(u_texA, clamp(uvA, 0.002, 0.998)).rgb;
  vec3 colB = texture2D(u_texB, clamp(uvB, 0.002, 0.998)).rgb;

  // Radial portal-wave transition from center
  float distC = length((v_uv - center) * vec2(screenRatio, 1.0));
  float portalWave = smoothstep(distC - 0.28, distC + 0.28, m * 1.45 - 0.18);
  float edgeGuard = smoothstep(0.0, 0.15, m) * smoothstep(1.0, 0.85, m);
  float finalMix = mix(m, portalWave, 0.35 * edgeGuard);

  vec3 col = mix(colA, colB, finalMix);

  // Breathing champagne candlelight pulse on warm highlights
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  float pulse = 0.97 + 0.03 * sin(u_time * 1.15);
  col += vec3(0.87, 0.69, 0.38) * smoothstep(0.55, 1.0, luma) * 0.08 * pulse;

  // Subtle drifting golden dust motes (3 parallax layers)
  float dust = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) + 1.0;
    vec2 gUv = v_uv * (8.0 + fi * 5.0) + vec2(u_time * 0.03 * fi, -u_time * 0.045 * fi);
    vec2 cell = floor(gUv);
    vec2 f = fract(gUv) - 0.5;
    float rnd = hash21(cell + fi * 13.7);
    if (rnd > 0.84) {
      vec2 offset = vec2(hash21(cell + 1.3) - 0.5, hash21(cell + 7.1) - 0.5) * 0.5;
      float d = length(f - offset);
      float twinkle = 0.55 + 0.45 * sin(u_time * 2.1 + rnd * 25.0);
      dust += smoothstep(0.065, 0.0, d) * twinkle * (0.45 / fi);
    }
  }
  col += vec3(0.88, 0.72, 0.42) * dust * 0.32;

  // Film grain sutil
  float grain = hash21(v_uv * u_res + fract(u_time));
  col += (grain - 0.5) * 0.015;

  gl_FragColor = vec4(col, 1.0);
}
`;

function synthesizeDepthCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const w = 256;
  const h = 144;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let y = 0; y < h; y++) {
    const ny = y / h - 0.48;
    for (let x = 0; x < w; x++) {
      const nx = x / w - 0.54;
      const idx = (y * w + x) * 4;
      const luma = (px[idx] * 0.299 + px[idx + 1] * 0.587 + px[idx + 2] * 0.114) / 255;
      const radial = Math.min(1, Math.hypot(nx * 1.4, ny * 1.2));
      const depth = Math.max(0.08, Math.min(1, 0.72 * radial + 0.28 * (1 - luma)));
      const val = Math.round(depth * 255);
      px[idx] = val;
      px[idx + 1] = val;
      px[idx + 2] = val;
      px[idx + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

export function SpatialHeroCanvas({
  scenes,
  progressRef,
  continuousIndex
}: SpatialHeroCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [useWebGL, setUseWebGL] = React.useState(false);

  React.useEffect(() => {
    const isMobile = window.innerWidth < 768;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const navConn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
    if (isMobile || coarse || reduced || navConn?.saveData) {
      setUseWebGL(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) {
      setUseWebGL(false);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const makeTex = (source: TexImageSource) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      return t;
    };

    const sceneTextures: Array<WebGLTexture | null> = scenes.map(() => null);
    const depthTextures: Array<WebGLTexture | null> = scenes.map(() => null);
    let readyCount = 0;
    let alive = true;

    scenes.forEach((src, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!alive) return;
        sceneTextures[i] = makeTex(img);
        depthTextures[i] = makeTex(synthesizeDepthCanvas(img));
        readyCount++;
        if (readyCount === 1) {
          setUseWebGL(true);
        }
      };
      img.src = src;
    });

    const uTexA = gl.getUniformLocation(prog, "u_texA");
    const uTexB = gl.getUniformLocation(prog, "u_texB");
    const uDepthA = gl.getUniformLocation(prog, "u_depthA");
    const uDepthB = gl.getUniformLocation(prog, "u_depthB");
    const uMix = gl.getUniformLocation(prog, "u_mix");
    const uLocalZoom = gl.getUniformLocation(prog, "u_localZoom");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uImgAspect = gl.getUniformLocation(prog, "u_imgAspect");

    const mouseTarget = { x: 0, y: 0 };
    const mouseCur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouseTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const t0 = performance.now();

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden || window.scrollY > window.innerHeight * 3.6) return;

      const totalStops = scenes.length - 1;
      const cont = Math.max(0, Math.min(totalStops, progressRef.current * totalStops));
      const idxA = Math.min(totalStops, Math.floor(cont));
      const idxB = Math.min(totalStops, idxA + 1);
      const frac = cont - idxA;

      const texA = sceneTextures[idxA] ?? sceneTextures[0];
      const texB = sceneTextures[idxB] ?? texA;
      const depA = depthTextures[idxA] ?? depthTextures[0];
      const depB = depthTextures[idxB] ?? depA;
      if (!texA || !texB || !depA || !depB) return;

      mouseCur.x += (mouseTarget.x - mouseCur.x) * 0.06;
      mouseCur.y += (mouseTarget.y - mouseCur.y) * 0.06;

      const mixVal = frac > 0.58 ? (frac - 0.58) / 0.42 : 0;
      const localZoom = Math.min(1, frac / 0.68);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.uniform1i(uTexA, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.uniform1i(uTexB, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, depA);
      gl.uniform1i(uDepthA, 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, depB);
      gl.uniform1i(uDepthB, 3);

      gl.uniform1f(uMix, mixVal);
      gl.uniform1f(uLocalZoom, localZoom);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform2f(uMouse, mouseCur.x, mouseCur.y);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uImgAspect, 16 / 9, 1);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      alive = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [scenes, progressRef]);

  return (
    <>
      {/* Fallback liviano CSS para móviles / reduced-motion (60fps, cero carga GPU WebGL) */}
      <div
        id="spatial-fallback-layers"
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-500 ${
          useWebGL ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {scenes.map((src, i) => {
          const dist = Math.abs(continuousIndex - i);
          const opacity = Math.max(0, 1 - dist * 1.15);
          const scale = 1.02 + Math.max(0, 1 - Math.min(1, dist)) * 0.05;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover will-change-transform"
              style={{
                opacity,
                transform: `scale(${scale.toFixed(4)})`
              }}
            />
          );
        })}
      </div>

      {/* Motor WebGL Depth-Map Parallax en escritorio */}
      <canvas
        ref={canvasRef}
        id="spatial-webgl-canvas"
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full block transition-opacity duration-500 ${
          useWebGL ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
    </>
  );
}
