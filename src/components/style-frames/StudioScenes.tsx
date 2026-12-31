"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * 1. ENGINEERING MIND — Real-Time 3D Spatial Neural Network Sculpture (Three.js)
 */
export function NeuralSculptureScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let disposed = false;
    let inView = false;
    let rafId = 0;

    const w = el.clientWidth || 960;
    const h = el.clientHeight || 540;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.14);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 30);
    camera.position.set(0, 0.25, 5.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // 420 spatial nodes arranged in 5 cortical / transformer manifold rings
    const nodeCount = 420;
    const positions = new Float32Array(nodeCount * 3);
    const colors = new Float32Array(nodeCount * 3);
    const nodes: THREE.Vector3[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const layer = i % 5;
      const t = (i / nodeCount) * Math.PI * 2 * 5;
      const radius = 0.65 + (layer === 2 ? 1.35 : layer === 1 || layer === 3 ? 1.05 : 0.72) + (Math.random() - 0.5) * 0.45;
      const x = (layer - 2) * 0.92 + (Math.random() - 0.5) * 0.35;
      const y = Math.sin(t + layer) * radius * 0.72;
      const z = Math.cos(t + layer) * radius * 0.72;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      nodes.push(new THREE.Vector3(x, y, z));

      const isHot = i % 11 === 0;
      colors[i * 3] = isHot ? 1.0 : 0.86;
      colors[i * 3 + 1] = isHot ? 0.23 : 0.89;
      colors[i * 3 + 2] = isHot ? 0.11 : 0.95;
    }

    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    ptGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const ptMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
    });
    group.add(new THREE.Points(ptGeo, ptMat));

    // Synaptic connections between nearby layers
    const lineVerts: number[] = [];
    const lineColors: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < Math.min(nodeCount, i + 26); j++) {
        const d = nodes[i].distanceTo(nodes[j]);
        if (d < 1.15) {
          lineVerts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
          const hot = (i + j) % 9 === 0;
          lineColors.push(
            hot ? 1.0 : 0.55,
            hot ? 0.23 : 0.6,
            hot ? 0.11 : 0.68,
            hot ? 1.0 : 0.35,
            hot ? 0.23 : 0.4,
            hot ? 0.11 : 0.48
          );
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
    lineGeo.setAttribute("color", new THREE.Float32BufferAttribute(lineColors, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    const obs = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    obs.observe(el);

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 960;
      const nh = el.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.position.z = nw < 640 ? 8.8 : 6.4;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (!inView || document.hidden) return;
      const t = clock.getElapsedTime();
      group.rotation.y = t * 0.16;
      group.rotation.x = Math.sin(t * 0.22) * 0.14;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener("resize", onResize);
      ptGeo.dispose();
      ptMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={hostRef} className="h-full w-full" aria-label="3D spatial neural network sculpture" />;
}

/**
 * 2. QUEUEFREE — Isometric Hospital OPD Environment & Patient Routing Simulation
 */
export function QueueFreeIsometricCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let inView = false;
    let rafId = 0;
    const obs = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
    });
    obs.observe(canvas);

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect?.width ?? 960));
      const h = Math.max(320, Math.floor(rect?.height ?? 520));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const iso = (x: number, y: number, z: number, cx: number, cy: number, s: number) => ({
      x: cx + (x - y) * 0.866 * s,
      y: cy + (x + y) * 0.5 * s - z * s,
    });

    const drawBox = (
      x: number,
      y: number,
      w: number,
      d: number,
      h: number,
      cx: number,
      cy: number,
      s: number,
      stroke: string,
      fill: string
    ) => {
      const p = [
        iso(x, y, h, cx, cy, s),
        iso(x + w, y, h, cx, cy, s),
        iso(x + w, y + d, h, cx, cy, s),
        iso(x, y + d, h, cx, cy, s),
        iso(x, y + d, 0, cx, cy, s),
        iso(x + w, y + d, 0, cx, cy, s),
        iso(x + w, y, 0, cx, cy, s),
      ];
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      // Top
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right wall
      ctx.beginPath();
      ctx.moveTo(p[1].x, p[1].y);
      ctx.lineTo(p[6].x, p[6].y);
      ctx.lineTo(p[5].x, p[5].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Left wall
      ctx.beginPath();
      ctx.moveTo(p[3].x, p[3].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[5].x, p[5].y);
      ctx.lineTo(p[4].x, p[4].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    const start = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!inView || document.hidden) return;
      const t = (now - start) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.56;
      const cy = h * 0.44;
      const s = Math.min(w, h) * 0.048;

      // Isometric Hospital Floor Grid
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      for (let g = -6; g <= 6; g++) {
        const a = iso(g, -6, 0, cx, cy, s);
        const b = iso(g, 6, 0, cx, cy, s);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        const c = iso(-6, g, 0, cx, cy, s);
        const d = iso(6, g, 0, cx, cy, s);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Architectural Zones: QR Check-In Desk, Waiting Lounge, 3 Consultation Suites
      drawBox(-5.2, -2.5, 2.2, 2.4, 0.9, cx, cy, s, "rgba(255,255,255,0.28)", "rgba(255,255,255,0.04)");
      drawBox(-1.6, -1.6, 3.2, 3.4, 0.45, cx, cy, s, "rgba(255,59,29,0.5)", "rgba(255,59,29,0.08)");
      drawBox(2.8, -4.6, 2.6, 2.2, 1.35, cx, cy, s, "rgba(255,255,255,0.3)", "rgba(255,255,255,0.05)");
      drawBox(2.8, -1.1, 2.6, 2.2, 1.35, cx, cy, s, "rgba(255,59,29,0.75)", "rgba(255,59,29,0.14)");
      drawBox(2.8, 2.4, 2.6, 2.2, 1.35, cx, cy, s, "rgba(255,255,255,0.3)", "rgba(255,255,255,0.05)");

      // Routing paths
      const routePts = [
        iso(-4.1, -1.3, 0.1, cx, cy, s),
        iso(0, 0, 0.1, cx, cy, s),
        iso(2.8, 0, 0.1, cx, cy, s),
      ];
      ctx.strokeStyle = "#ff3b1d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(routePts[0].x, routePts[0].y);
      ctx.lineTo(routePts[1].x, routePts[1].y);
      ctx.lineTo(routePts[2].x, routePts[2].y);
      ctx.stroke();

      // Animated patient tokens moving smoothly along the OPD route
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.28 + i * 0.25) % 1;
        const pos =
          p < 0.5
            ? {
                x: routePts[0].x + (routePts[1].x - routePts[0].x) * (p * 2),
                y: routePts[0].y + (routePts[1].y - routePts[0].y) * (p * 2),
              }
            : {
                x: routePts[1].x + (routePts[2].x - routePts[1].x) * ((p - 0.5) * 2),
                y: routePts[1].y + (routePts[2].y - routePts[1].y) * ((p - 0.5) * 2),
              };
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp architectural labels
      ctx.font = "500 10px monospace";
      ctx.fillStyle = "#a1a1aa";
      const l1 = iso(-4.1, -2.9, 1.2, cx, cy, s);
      ctx.fillText("QR CHECK-IN", l1.x - 24, l1.y);
      const l2 = iso(0, -2.0, 0.9, cx, cy, s);
      ctx.fillStyle = "#ff563a";
      ctx.fillText("LIVE QUEUE", l2.x - 28, l2.y);
      const l3 = iso(4.1, -1.0, 1.8, cx, cy, s);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("OPD ROOMS 01-03", l3.x - 36, l3.y);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" aria-label="Isometric QueueFree hospital routing simulation" />;
}

/**
 * 3. TURBOFANGUARD — Real-Time 3D Axial Turbofan Cutaway & Sensor Telemetry (Three.js)
 */
export function Turbofan3DScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let disposed = false;
    let inView = false;
    let rafId = 0;

    const w = el.clientWidth || 960;
    const h = el.clientHeight || 540;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    camera.position.set(3.4, 1.35, w < 640 ? 8.8 : 6.4);
    camera.lookAt(0, 0.05, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const turbine = new THREE.Group();
    scene.add(turbine);

    // Exploded axial stages: Fan, LPC, HPC, Combustor (vermilion), HPT, LPT
    const stages = [
      { z: 1.4, r: 1.15, blades: 22, color: 0xe4e4e7 },
      { z: 0.75, r: 0.9, blades: 18, color: 0xa1a1aa },
      { z: 0.15, r: 0.72, blades: 16, color: 0xa1a1aa },
      { z: -0.45, r: 0.78, blades: 14, color: 0xff3b1d },
      { z: -1.05, r: 0.68, blades: 16, color: 0xff563a },
      { z: -1.55, r: 0.88, blades: 20, color: 0xd4d4d8 },
    ];

    const disposables: { dispose: () => void }[] = [];
    const rotors: THREE.Group[] = [];

    stages.forEach((st, idx) => {
      const stageGroup = new THREE.Group();
      stageGroup.position.z = st.z;

      const ringGeo = new THREE.TorusGeometry(st.r, 0.018, 8, 48);
      const ringMat = new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.78 });
      stageGroup.add(new THREE.Mesh(ringGeo, ringMat));
      disposables.push(ringGeo, ringMat);

      const bladeVerts: number[] = [];
      for (let b = 0; b < st.blades; b++) {
        const a = (b / st.blades) * Math.PI * 2;
        bladeVerts.push(Math.cos(a) * (st.r * 0.25), Math.sin(a) * (st.r * 0.25), 0);
        bladeVerts.push(Math.cos(a) * st.r, Math.sin(a) * st.r, 0);
      }
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute("position", new THREE.Float32BufferAttribute(bladeVerts, 3));
      const bMat = new THREE.LineBasicMaterial({ color: st.color, transparent: true, opacity: idx === 3 ? 0.9 : 0.45 });
      stageGroup.add(new THREE.LineSegments(bGeo, bMat));
      disposables.push(bGeo, bMat);

      turbine.add(stageGroup);
      rotors.push(stageGroup);
    });

    // Central shaft
    const shaftGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.6, 16);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
    turbine.add(new THREE.Mesh(shaftGeo, shaftMat));
    disposables.push(shaftGeo, shaftMat);

    const obs = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
    });
    obs.observe(el);

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 960;
      const nh = el.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.position.z = nw < 640 ? 8.8 : 6.4;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (!inView || document.hidden) return;
      const t = clock.getElapsedTime();
      rotors.forEach((r, i) => {
        r.rotation.z = t * (0.45 + i * 0.12);
      });
      turbine.rotation.y = Math.sin(t * 0.25) * 0.2;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return <div ref={hostRef} className="h-full w-full" aria-label="3D Turbofan engine cutaway" />;
}
