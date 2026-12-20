import React, { useEffect, useRef, useState } from 'react';
import type { AnimationMode } from '../types/chat';
import type { BackgroundScene } from '../config/backgrounds';

interface FuturisticBackgroundProps {
  scene: BackgroundScene;
  animationMode: AnimationMode;
  batterySaver?: boolean;
  particleScale?: number;
  maxDpr?: number;
  targetFps?: number;
}

interface SeedNode {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  phase: number;
  cIdx: 0 | 1 | 2;
}

function renderSceneCanvas(
  canvas: HTMLCanvasElement,
  scene: BackgroundScene,
  effectiveMode: AnimationMode,
  particleScale = 1,
  maxDpr = 1.75,
  targetFps = 60
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;

  const isMobile = window.innerWidth < 768;
  const baseDensity = effectiveMode === 'off' ? 0.55 : effectiveMode === 'reduced' ? 0.65 : isMobile ? 0.72 : 1;
  const density = Math.max(0.28, Math.min(1, baseDensity * particleScale));
  const cappedDpr = Math.max(1, Math.min(maxDpr, isMobile ? Math.min(maxDpr, 1.25) : maxDpr));
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, cappedDpr);

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const cap = Math.max(1, Math.min(maxDpr, width < 768 ? Math.min(maxDpr, 1.25) : maxDpr));
    dpr = Math.min(window.devicePixelRatio || 1, cap);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const colors = [scene.primaryRgb, scene.secondaryRgb, scene.accentRgb];
  const nodeCount = Math.max(24, Math.round(70 * density));
  const nodes: SeedNode[] = Array.from({ length: nodeCount }, (_, i) => ({
    x: (Math.random() - 0.5) * 1400,
    y: (Math.random() - 0.5) * 900,
    z: Math.random() * 900 + 80,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.3,
    vz: Math.random() * 0.55 + 0.16,
    size: Math.random() * 2.4 + 0.9,
    phase: Math.random() * Math.PI * 2,
    cIdx: (i % 3) as 0 | 1 | 2,
  }));

  // Static vertices for 3D cubes
  const cubeVerts: [number, number, number][] = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ];
  const cubeEdges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  // Static vertices for octahedron / crystals
  const crystalVerts: [number, number, number][] = [
    [0, -1.6, 0], [0.85, -0.2, 0.4], [-0.85, -0.2, 0.4],
    [0, -0.2, -0.95], [0, 1.5, 0],
  ];
  const crystalEdges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1],
    [4, 1], [4, 2], [4, 3],
  ];

  let rafId = 0;
  let t = 0;
  let lastDraw = 0;
  let visible = !document.hidden;
  const minFrameMs = targetFps > 0 && targetFps < 55 ? 1000 / targetFps : 0;
  const speedScale = effectiveMode === 'reduced' ? 0.38 : 1;

  const drawBackdrop = () => {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, scene.bgStart);
    grad.addColorStop(0.5, scene.bgMid);
    grad.addColorStop(1, scene.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const cx = width * (0.24 + Math.sin(t * 0.4) * 0.06);
    const cy = height * (0.22 + Math.cos(t * 0.35) * 0.05);
    const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.52);
    g1.addColorStop(0, `rgba(${scene.primaryRgb}, 0.18)`);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const c2x = width * (0.78 + Math.cos(t * 0.32) * 0.06);
    const c2y = height * (0.74 + Math.sin(t * 0.42) * 0.05);
    const g2 = ctx.createRadialGradient(c2x, c2y, 0, c2x, c2y, Math.max(width, height) * 0.52);
    g2.addColorStop(0, `rgba(${scene.secondaryRgb}, 0.19)`);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);
  };

  const projectWireframe = (
    verts: [number, number, number][],
    edges: [number, number][],
    ox: number,
    oy: number,
    oz: number,
    rx: number,
    ry: number,
    radius: number,
    rgb: string,
    fillAlpha = 0.04
  ) => {
    const cx = width / 2;
    const cy = height / 2;
    const fov = 560;
    const cosX = Math.cos(rx), sinX = Math.sin(rx);
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    const pts: [number, number][] = verts.map(([vx, vy, vz]) => {
      const x1 = vx * cosY - vz * sinY;
      const z1 = vx * sinY + vz * cosY;
      const y2 = vy * cosX - z1 * sinX;
      const z2 = vy * sinX + z1 * cosX;
      const sc = fov / Math.max(80, oz + z2 * radius);
      return [cx + (ox + x1 * radius) * sc, cy + (oy + y2 * radius) * sc];
    });

    if (fillAlpha > 0) {
      ctx.fillStyle = `rgba(${rgb}, ${fillAlpha})`;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < Math.min(4, pts.length); i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = `rgba(${rgb}, 0.24)`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    }
    ctx.stroke();

    ctx.fillStyle = `rgba(${rgb}, 0.45)`;
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawStars = (alphaScale = 0.65) => {
    const cx = width / 2;
    const cy = height / 2;
    const fov = 560;
    for (const n of nodes) {
      if (effectiveMode !== 'off') {
        n.z -= n.vz * speedScale;
        if (n.z < 60) {
          n.z = 940;
          n.x = (Math.random() - 0.5) * 1400;
          n.y = (Math.random() - 0.5) * 900;
        }
      }
      const sc = fov / n.z;
      const sx = cx + n.x * sc;
      const sy = cy + n.y * sc;
      if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
      const fade = Math.max(0.08, Math.min(1, (980 - n.z) / 860));
      ctx.fillStyle = `rgba(${colors[n.cIdx]}, ${(fade * alphaScale).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.7, n.size * sc), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawFrame = (now = 0) => {
    rafId = 0;
    if (!visible) return;
    if (effectiveMode !== 'off' && minFrameMs > 0 && lastDraw > 0 && now - lastDraw < minFrameMs) {
      rafId = requestAnimationFrame(drawFrame);
      return;
    }
    lastDraw = now;

    t += 0.012 * speedScale;
    ctx.clearRect(0, 0, width, height);
    drawBackdrop();

    const cx = width / 2;
    const cy = height / 2;

    switch (scene.kind) {
      case 'crystal':
      case 'frost': {
        const count = scene.kind === 'frost' ? 5 : 6;
        for (let i = 0; i < count; i++) {
          const ox = (i / (count - 1) - 0.5) * width * 0.92;
          const oy = Math.sin(t * 0.7 + i * 1.3) * 44 + (i % 2 === 0 ? -40 : 50);
          projectWireframe(
            crystalVerts,
            crystalEdges,
            ox,
            oy,
            320 + (i % 3) * 140,
            0.35 + Math.sin(t * 0.4 + i) * 0.25,
            t * (0.35 + i * 0.05) * (i % 2 === 0 ? 1 : -1),
            44 + (i % 3) * 16,
            colors[i % 3],
            scene.kind === 'frost' ? 0.055 : 0.045
          );
        }
        drawStars(0.5);
        break;
      }

      case 'cubes': {
        for (let i = 0; i < 6; i++) {
          const angle = t * 0.22 + (i / 6) * Math.PI * 2;
          const ox = Math.cos(angle) * Math.min(width, 900) * 0.34;
          const oy = Math.sin(angle * 1.4) * height * 0.22;
          const oz = 360 + Math.sin(angle) * 150;
          projectWireframe(
            cubeVerts,
            cubeEdges,
            ox,
            oy,
            oz,
            t * 0.45 + i,
            t * 0.55 + i * 0.9,
            32 + (i % 3) * 14,
            colors[i % 3],
            0.05
          );
        }
        drawStars(0.45);
        break;
      }

      case 'liquid':
      case 'bioglass': {
        const orbs = scene.kind === 'bioglass' ? 7 : 5;
        for (let i = 0; i < orbs; i++) {
          const x = width * (0.15 + ((i * 0.21 + 0.08) % 0.78)) + Math.sin(t * 0.55 + i * 1.7) * 58;
          const y = height * (0.2 + ((i * 0.29) % 0.65)) + Math.cos(t * 0.48 + i * 1.3) * 44;
          const r = Math.min(width, height) * (0.16 + (i % 3) * 0.06);
          const og = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.06, x, y, r);
          og.addColorStop(0, `rgba(${colors[i % 3]}, 0.26)`);
          og.addColorStop(0.55, `rgba(${colors[(i + 1) % 3]}, 0.09)`);
          og.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();

          // Specular rim arc
          ctx.strokeStyle = `rgba(255,255,255,0.09)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, r * 0.62, Math.PI * 1.1, Math.PI * 1.65);
          ctx.stroke();
        }
        drawStars(0.32);
        break;
      }

      case 'galaxy': {
        const armCount = 3;
        const perArm = Math.max(18, Math.round(38 * density));
        for (let a = 0; a < armCount; a++) {
          const armOffset = (a / armCount) * Math.PI * 2;
          for (let i = 0; i < perArm; i++) {
            const frac = i / perArm;
            const radius = frac * Math.min(width, height) * 0.56;
            const theta = armOffset + frac * 4.4 + t * 0.14;
            const sx = cx + Math.cos(theta) * radius * 1.22;
            const sy = cy + Math.sin(theta) * radius * 0.62;
            const size = 1 + (1 - frac) * 2.4;
            ctx.fillStyle = `rgba(${colors[(a + i) % 3]}, ${(0.18 + (1 - frac) * 0.55).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Bright galactic core
        const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(width, height) * 0.25);
        core.addColorStop(0, `rgba(${scene.accentRgb}, 0.26)`);
        core.addColorStop(0.5, `rgba(${scene.primaryRgb}, 0.1)`);
        core.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, width, height);
        break;
      }

      case 'grid': {
        const horizonY = height * 0.58;
        ctx.strokeStyle = `rgba(${scene.primaryRgb}, 0.18)`;
        ctx.lineWidth = 1;
        const scroll = (t * 46) % 54;
        for (let i = 0; i < 10; i++) {
          const p = (i * 54 + scroll) / 540;
          const y = horizonY + Math.pow(p, 1.9) * (height - horizonY + 12);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 28, horizonY);
          ctx.lineTo(cx + i * 240, height + 20);
          ctx.stroke();
        }
        // Horizon glow band
        const hg = ctx.createLinearGradient(0, horizonY - 80, 0, horizonY + 50);
        hg.addColorStop(0, 'rgba(0,0,0,0)');
        hg.addColorStop(0.65, `rgba(${scene.accentRgb}, 0.18)`);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, horizonY - 80, width, 130);
        drawStars(0.45);
        break;
      }

      case 'aurora':
      case 'ocean':
      case 'horizon': {
        const bands = 4;
        for (let b = 0; b < bands; b++) {
          const baseY =
            scene.kind === 'aurora'
              ? height * (0.22 + b * 0.14)
              : height * (0.48 + b * 0.12);
          const amp = scene.kind === 'aurora' ? 54 : 32;
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width + 32; x += 32) {
            const y =
              baseY +
              Math.sin(x * 0.004 + t * (0.7 + b * 0.15) + b * 1.4) * amp +
              Math.cos(x * 0.009 - t * 0.5 + b) * (amp * 0.45);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          const wg = ctx.createLinearGradient(0, baseY - amp, 0, height);
          wg.addColorStop(0, `rgba(${colors[b % 3]}, ${scene.kind === 'aurora' ? 0.14 : 0.16})`);
          wg.addColorStop(0.45, `rgba(${colors[(b + 1) % 3]}, 0.06)`);
          wg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = wg;
          ctx.fill();

          ctx.strokeStyle = `rgba(${colors[b % 3]}, 0.25)`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        drawStars(0.4);
        break;
      }

      case 'lattice': {
        const projected: { x: number; y: number; r: number; c: string; a: number }[] = [];
        const fov = 560;
        for (const n of nodes) {
          if (effectiveMode !== 'off') {
            n.x += n.vx * speedScale * 1.4;
            n.y += n.vy * speedScale * 1.4;
            n.z -= n.vz * speedScale * 0.7;
            if (n.z < 120) n.z = 920;
            if (n.x < -720 || n.x > 720) n.vx *= -1;
            if (n.y < -460 || n.y > 460) n.vy *= -1;
          }
          const sc = fov / n.z;
          const sx = cx + n.x * sc;
          const sy = cy + n.y * sc;
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
          const a = Math.max(0.12, Math.min(0.85, (960 - n.z) / 840));
          projected.push({ x: sx, y: sy, r: Math.max(1, n.size * sc), c: colors[n.cIdx], a });
        }
        ctx.lineWidth = 0.85;
        const maxDist = isMobile ? 90 : 120;
        for (let i = 0; i < projected.length; i++) {
          const a = projected[i];
          for (let j = i + 1; j < Math.min(projected.length, i + 12); j++) {
            const b = projected[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < maxDist) {
              ctx.strokeStyle = `rgba(${a.c}, ${((1 - d / maxDist) * 0.28).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        for (const p of projected) {
          ctx.fillStyle = `rgba(${p.c}, ${p.a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'prism': {
        for (let i = 0; i < 6; i++) {
          const px = cx + Math.cos(t * 0.25 + i * 1.1) * width * 0.28;
          const py = cy + Math.sin(t * 0.3 + i * 1.5) * height * 0.22;
          const size = 90 + (i % 3) * 55;
          const ang = t * 0.18 * (i % 2 === 0 ? 1 : -1) + i;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = `rgba(${colors[i % 3]}, 0.065)`;
          ctx.strokeStyle = `rgba(${colors[(i + 1) % 3]}, 0.24)`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.lineTo(size * 0.78, size * 0.55);
          ctx.lineTo(-size * 0.78, size * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        drawStars(0.45);
        break;
      }

      case 'rain': {
        ctx.lineWidth = 1.4;
        for (const n of nodes) {
          if (effectiveMode !== 'off') {
            n.y += (3.8 + n.vz * 4) * speedScale;
            n.x -= 0.7 * speedScale;
            if (n.y > 480) {
              n.y = -480;
              n.x = (Math.random() - 0.5) * 1400;
            }
          }
          const sx = cx + n.x * 0.85;
          const sy = cy + n.y;
          const len = 16 + n.size * 14;
          const lg = ctx.createLinearGradient(sx, sy, sx + len * 0.18, sy - len);
          lg.addColorStop(0, `rgba(${colors[n.cIdx]}, 0.42)`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.strokeStyle = lg;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + len * 0.18, sy - len);
          ctx.stroke();
        }
        break;
      }

      case 'rings': {
        const ringCount = 5;
        for (let i = 0; i < ringCount; i++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * (0.14 + i * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 0.55);
          const rx = Math.min(width, height) * (0.16 + i * 0.08);
          const ry = rx * (0.34 + (i % 3) * 0.12);
          ctx.strokeStyle = `rgba(${colors[i % 3]}, ${0.28 - i * 0.03})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Orbiting bead
          const beadAng = t * (0.8 + i * 0.25) + i * 2;
          const bx = Math.cos(beadAng) * rx;
          const by = Math.sin(beadAng) * ry;
          ctx.fillStyle = `rgba(${scene.accentRgb}, 0.85)`;
          ctx.beginPath();
          ctx.arc(bx, by, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawStars(0.42);
        break;
      }

      case 'tunnel': {
        const ringCount = 12;
        const maxR = Math.hypot(width, height) * 0.58;
        for (let i = 0; i < ringCount; i++) {
          const p = ((i / ringCount) + (t * 0.16) % 1) % 1;
          const r = Math.pow(p, 2.2) * maxR;
          ctx.strokeStyle = `rgba(${colors[i % 3]}, ${(p * 0.34).toFixed(3)})`;
          ctx.lineWidth = 1 + p * 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 1.15, r * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawStars(0.5);
        break;
      }

      case 'eclipse': {
        const ex = cx;
        const ey = cy * 0.86;
        const r = Math.min(width, height) * 0.19;
        // Outer corona flare
        const cor = ctx.createRadialGradient(ex, ey, r * 0.82, ex, ey, r * 2.5);
        cor.addColorStop(0, `rgba(${scene.primaryRgb}, 0.45)`);
        cor.addColorStop(0.28, `rgba(${scene.secondaryRgb}, 0.2)`);
        cor.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.arc(ex, ey, r * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Rim arc
        ctx.strokeStyle = `rgba(${scene.accentRgb}, 0.55)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ex, ey, r, t * 0.15, t * 0.15 + Math.PI * 1.35);
        ctx.stroke();

        // Dark core sphere
        ctx.fillStyle = '#05060f';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.96, 0, Math.PI * 2);
        ctx.fill();

        drawStars(0.55);
        break;
      }
    }

    if (effectiveMode !== 'off') {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  const onVisibility = () => {
    visible = !document.hidden;
    if (visible && effectiveMode !== 'off' && !rafId) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  drawFrame();

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

export const FuturisticBackground: React.FC<FuturisticBackgroundProps> = React.memo(({
  scene,
  animationMode,
  batterySaver = false,
  particleScale = 1,
  maxDpr = 1.75,
  targetFps = 60,
}) => {
  const [layers, setLayers] = useState<{
    front: BackgroundScene;
    back: BackgroundScene | null;
    frontOpacity: number;
  }>({ front: scene, back: null, frontOpacity: 1 });

  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const effectiveMode: AnimationMode = batterySaver
    ? 'off'
    : prefersReduced && animationMode === 'full'
      ? 'reduced'
      : animationMode;

  // Trigger silky ~1.5s crossfade whenever scene changes — zero flash
  useEffect(() => {
    setLayers((prev) => {
      if (prev.front.id === scene.id) return prev;
      return {
        back: prev.front,
        front: scene,
        frontOpacity: 0,
      };
    });

    const raf = window.requestAnimationFrame(() => {
      setLayers((prev) =>
        prev.front.id === scene.id ? { ...prev, frontOpacity: 1 } : prev
      );
    });

    if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = window.setTimeout(() => {
      setLayers((prev) => ({ ...prev, back: null }));
    }, 1600);

    return () => {
      window.cancelAnimationFrame(raf);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, [scene]);

  useEffect(() => {
    if (!frontCanvasRef.current) return;
    return renderSceneCanvas(frontCanvasRef.current, layers.front, effectiveMode, particleScale, maxDpr, targetFps);
  }, [layers.front, effectiveMode, particleScale, maxDpr, targetFps]);

  useEffect(() => {
    if (!layers.back || !backCanvasRef.current) return;
    return renderSceneCanvas(backCanvasRef.current, layers.back, effectiveMode, particleScale, maxDpr, targetFps);
  }, [layers.back, effectiveMode, particleScale, maxDpr, targetFps]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden"
      style={{ background: scene.bgStart }}
    >
      {layers.back && (
        <canvas
          ref={backCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
      )}
      <canvas
        ref={frontCanvasRef}
        className="absolute inset-0 w-full h-full"
        style={{
          opacity: layers.frontOpacity,
          transition: effectiveMode === 'off' ? 'opacity 600ms ease' : 'opacity 1500ms ease-in-out',
        }}
      />
      {/* Gentle depth vignette for crisp WCAG text legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(4,7,18,0.08) 0%, rgba(4,7,18,0.48) 100%)',
        }}
      />
    </div>
  );
});
