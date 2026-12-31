"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface ArchitectureOfAMindProps {
  /** 0.0 -> 1.0 deterministic continuous progress across all 6 acts */
  progress: number;
  onStats?: (fps: number, sceneLabel: string) => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function createStudioEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x0b0d13);

  const geo = new THREE.PlaneGeometry(18, 18);
  const top = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide }));
  top.position.set(0, 9, 2);
  top.rotation.x = Math.PI / 2;
  env.add(top);

  const cool = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide }));
  cool.position.set(-10, 2, -2);
  cool.rotation.y = Math.PI / 2;
  env.add(cool);

  const warm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff280a, side: THREE.DoubleSide }));
  warm.position.set(10, -1, -3);
  warm.rotation.y = -Math.PI / 2;
  env.add(warm);

  const tex = pmrem.fromScene(env, 0.04).texture;
  geo.dispose();
  (top.material as THREE.Material).dispose();
  (cool.material as THREE.Material).dispose();
  (warm.material as THREE.Material).dispose();
  pmrem.dispose();
  return tex;
}

export function ArchitectureOfAMind({ progress, onStats }: ArchitectureOfAMindProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const progRef = useRef(progress);
  const onStatsRef = useRef(onStats);
  progRef.current = progress;
  onStatsRef.current = onStats;

  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let disposed = false;
    let rafId = 0;

    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040406);
    scene.fog = new THREE.FogExp2(0x040406, 0.028);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 90);
    camera.position.set(0, 0.6, 8.8);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const envTex = createStudioEnv(renderer);
    scene.environment = envTex;

    const disposables: { dispose: () => void }[] = [envTex];

    // Lighting — tuned for saturated #FF3B1D vermilion (no peach blow-out)
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x090b10, 0.42);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.45);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.72);
    fillLight.position.set(-6, -2, 5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.95);
    rimLight.position.set(-5, 5, -7);
    scene.add(rimLight);
    const vermLight = new THREE.PointLight(0xff280a, 8.0, 18);
    vermLight.position.set(0, 0, 1.8);
    scene.add(vermLight);

    // PBR Materials
    const graphiteMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      metalness: 0.84,
      roughness: 0.28,
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xd1d9e6,
      metalness: 0.92,
      roughness: 0.20,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xff280a,
      emissive: 0xff2206,
      emissiveIntensity: 1.55,
      roughness: 0.24,
      metalness: 0.12,
    });
    const cyanSignalMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.2,
    });
    disposables.push(graphiteMat, titaniumMat, vermilionMat, cyanSignalMat);

    // =========================================================================
    // ACT 1: ARCHITECTURAL PORTRAIT (No picture frame — integrated into monoliths!)
    // =========================================================================
    const identityGroup = new THREE.Group();
    const finGeo = new THREE.BoxGeometry(0.42, 6.4, 1.6);
    for (let i = -4; i <= 4; i++) {
      if (Math.abs(i) < 1) continue;
      const fin = new THREE.Mesh(finGeo, graphiteMat);
      fin.position.set(i * 1.35, 0.2, -1.1 - Math.abs(i) * 0.42);
      fin.scale.y = 1.0 - Math.abs(i) * 0.08;
      identityGroup.add(fin);
    }
    // Authentic portrait softly integrated on a recessed architectural plane (no border frame!)
    const portGeo = new THREE.PlaneGeometry(4.2, 4.04);
    const portMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const loader = new THREE.TextureLoader();
    loader.load("/images/portrait-photo.webp", (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      portMat.map = tex;
      portMat.needsUpdate = true;
      disposables.push(tex);
    });
    const portraitPlane = new THREE.Mesh(portGeo, portMat);
    portraitPlane.position.set(0.0, 0.15, -0.45);
    identityGroup.add(portraitPlane);
    // Floor vermilion light slit
    const slitGeo = new THREE.BoxGeometry(0.09, 0.03, 9.5);
    const floorSlit = new THREE.Mesh(slitGeo, vermilionMat);
    floorSlit.position.set(0, -2.25, 1.5);
    identityGroup.add(floorSlit);
    scene.add(identityGroup);
    disposables.push(finGeo, portGeo, portMat, slitGeo);

    // =========================================================================
    // ACT 2–5: 361 INSTANCED ELEMENTS (19x19 grid!)
    // Morphs continuously: Chaos -> Intricate Thinking Sculpture ->
    // Mechanical Modular System -> Dynamic Analytical Wave Landscape -> Horizon Floor
    // =========================================================================
    const GRID = 19;
    const INST_COUNT = GRID * GRID; // 361
    const instGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const instMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.86,
      roughness: 0.24,
    });
    const instMesh = new THREE.InstancedMesh(instGeo, instMat, INST_COUNT);
    scene.add(instMesh);
    disposables.push(instGeo, instMat);

    const pChaos: THREE.Vector3[] = [];
    const pSculpt: THREE.Vector3[] = [];
    const pMech: THREE.Vector3[] = [];
    const pWaveBase: { x: number; z: number; dist: number }[] = [];
    const instColor = new THREE.Color();

    for (let i = 0; i < INST_COUNT; i++) {
      const ix = i % GRID;
      const iz = Math.floor(i / GRID);
      const nx = ix - (GRID - 1) / 2;
      const nz = iz - (GRID - 1) / 2;
      const dist = Math.sqrt(nx * nx + nz * nz);

      // Deterministic pseudo-random chaos
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164) * 43758.5453;
      const r3 = s3 - Math.floor(s3);
      pChaos.push(new THREE.Vector3((r1 - 0.5) * 14, (r2 - 0.5) * 9, (r3 - 0.5) * 11));

      // Multi-shell self-assembling sculptural lattice (3 nested Fibonacci shells)
      const shell = i % 3;
      const sRad = shell === 0 ? 1.45 : shell === 1 ? 2.25 : 3.05;
      const phi = Math.acos(1 - 2 * ((i + 0.5) / INST_COUNT));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      pSculpt.push(
        new THREE.Vector3(
          sRad * Math.sin(phi) * Math.cos(theta),
          sRad * Math.cos(phi),
          sRad * Math.sin(phi) * Math.sin(theta)
        )
      );

      // Interlocking mechanical modular chassis (3 parallel blade banks)
      const bank = i % 3;
      const slot = Math.floor(i / 3);
      const bx = (slot % 12 - 5.5) * 0.52;
      const by = (Math.floor(slot / 12) - 4.5) * 0.36;
      const bz = (bank - 1) * 1.15;
      pMech.push(new THREE.Vector3(bx, by, bz));

      pWaveBase.push({ x: nx * 0.44, z: nz * 0.44, dist });

      // Material coloring: graphite, brushed silver, selective saturated vermilion
      if (i % 17 === 0 || dist < 1.2) {
        instColor.setHex(0xff280a);
      } else if (i % 4 === 0) {
        instColor.setHex(0xcbd5e1);
      } else {
        instColor.setHex(0x232836);
      }
      instMesh.setColorAt(i, instColor);
    }
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;

    // =========================================================================
    // ACT 3: 7-LAYER COMPUTATIONAL WAFER ARCHITECTURE (Directional Signal Pulse)
    // =========================================================================
    const intelGroup = new THREE.Group();
    const waferGeo = new THREE.BoxGeometry(4.4, 0.055, 4.4);
    const conduitGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.58, 12);
    const conduits: THREE.Mesh[] = [];
    for (let l = 0; l < 7; l++) {
      const y = -1.75 + l * 0.58;
      const wf = new THREE.Mesh(waferGeo, l % 2 === 0 ? graphiteMat : titaniumMat);
      wf.position.y = y;
      const s = 1.0 - Math.abs(l - 3) * 0.08;
      wf.scale.set(s, 1, s);
      intelGroup.add(wf);
      if (l < 6) {
        [
          [-1.1, -1.1],
          [1.1, -1.1],
          [-1.1, 1.1],
          [1.1, 1.1],
          [0, 0],
        ].forEach(([cx, cz], ci) => {
          const c = new THREE.Mesh(
            conduitGeo,
            ci === 4 || (l + ci) % 3 === 0 ? vermilionMat : cyanSignalMat
          );
          c.position.set(cx, y + 0.29, cz);
          intelGroup.add(c);
          conduits.push(c);
        });
      }
    }
    scene.add(intelGroup);
    disposables.push(waferGeo, conduitGeo);

    // =========================================================================
    // ACT 6: MONUMENTAL BRUTALIST SANCTUARY & VERMILION HORIZON SLIT
    // =========================================================================
    const visionGroup = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(1.15, 9.2, 1.6);
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const pil = new THREE.Mesh(pillarGeo, graphiteMat);
        pil.position.set(side * (2.8 + i * 1.65), 1.8, -1.0 - i * 2.5);
        visionGroup.add(pil);
      }
    }
    const horizonSlitGeo = new THREE.BoxGeometry(0.68, 9.0, 0.22);
    const horizonSlit = new THREE.Mesh(horizonSlitGeo, vermilionMat);
    horizonSlit.position.set(0, 1.7, -9.8);
    visionGroup.add(horizonSlit);
    const horizonBarGeo = new THREE.BoxGeometry(20, 0.16, 0.22);
    const horizonBar = new THREE.Mesh(horizonBarGeo, vermilionMat);
    horizonBar.position.set(0, -2.1, -9.4);
    visionGroup.add(horizonBar);
    scene.add(visionGroup);
    disposables.push(pillarGeo, horizonSlitGeo, horizonBarGeo);

    // =========================================================================
    // 2,400 GPU PARTICLES (Continuous Atmospheric Flow)
    // =========================================================================
    const ptCount = 2400;
    const pArr = new Float32Array(ptCount * 3);
    const cArr = new Float32Array(ptCount * 3);
    for (let i = 0; i < ptCount; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.54;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 53.77) * 43758.54;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 91.13) * 43758.54;
      const r3 = s3 - Math.floor(s3);
      pArr[i * 3] = (r1 - 0.5) * 18;
      pArr[i * 3 + 1] = (r2 - 0.5) * 11;
      pArr[i * 3 + 2] = (r3 - 0.5) * 16;
      const hot = i % 9 === 0;
      cArr[i * 3] = hot ? 1.0 : 0.72;
      cArr[i * 3 + 1] = hot ? 0.18 : 0.78;
      cArr[i * 3 + 2] = hot ? 0.08 : 0.88;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
    ptGeo.setAttribute("color", new THREE.BufferAttribute(cArr, 3));
    const ptMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ptCloud = new THREE.Points(ptGeo, ptMat);
    scene.add(ptCloud);
    disposables.push(ptGeo, ptMat);

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || window.innerWidth;
      const nh = el.clientHeight || window.innerHeight;
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    const dummy = new THREE.Object3D();
    const camGoal = new THREE.Vector3();
    const lookGoal = new THREE.Vector3();
    const currLook = new THREE.Vector3();

    const clock = new THREE.Clock();
    let frameCount = 0;
    let fpsLast = performance.now();

    const tick = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const t = clock.getElapsedTime();
      const p = clamp01(progRef.current);

      // Act weights
      const wId = 1 - smoothstep(0.14, 0.22, p);
      const wIntel = smoothstep(0.32, 0.40, p) * (1 - smoothstep(0.50, 0.58, p));
      const wVis = smoothstep(0.82, 0.90, p);

      // 1) Identity Portrait (integrated inside architectural monolith fins)
      identityGroup.visible = wId > 0.01;
      portMat.opacity = wId * 0.96;
      portraitPlane.position.z = lerp(-0.45, -1.6, 1 - wId);
      identityGroup.position.y = lerp(0, -1.4, 1 - wId);

      // 2) Instanced 361 Sculptural Elements Morph
      const c2s = smoothstep(0.18, 0.34, p); // Chaos -> Thinking Sculpture
      const s2m = smoothstep(0.50, 0.62, p); // Sculpture -> Mechanical Modules
      const m2w = smoothstep(0.68, 0.78, p); // Mechanical -> Analytical Wave Landscape
      const w2h = smoothstep(0.82, 0.94, p); // Wave -> Flat Vision Horizon Floor

      instMesh.visible = p > 0.12 && wIntel < 0.92;
      for (let i = 0; i < INST_COUNT; i++) {
        const wb = pWaveBase[i];
        const waveY =
          -1.65 +
          1.85 * Math.exp(-wb.dist * wb.dist * 0.075) * (0.65 + 0.35 * Math.cos(wb.dist * 1.35 - t * 2.1));

        // Base morph path
        let x = lerp(pChaos[i].x, pSculpt[i].x, c2s);
        let y = lerp(pChaos[i].y, pSculpt[i].y, c2s);
        let z = lerp(pChaos[i].z, pSculpt[i].z, c2s);

        x = lerp(x, pMech[i].x, s2m);
        y = lerp(y, pMech[i].y, s2m);
        z = lerp(z, pMech[i].z, s2m);

        x = lerp(x, wb.x, m2w);
        y = lerp(y, waveY, m2w);
        z = lerp(z, wb.z, m2w);

        // Flatten into monumental floor reflecting horizon
        y = lerp(y, -2.25, w2h);

        dummy.position.set(x, y, z);
        const sx = lerp(1.0, 1.32, s2m * (1 - m2w));
        const sy = m2w > 0.01 ? lerp(1.0, Math.max(0.35, (waveY + 2.2) * 1.15), m2w * (1 - w2h)) : 0.72;
        dummy.scale.set(sx, lerp(sy, 0.25, w2h), lerp(0.55, 1.15, m2w));
        dummy.rotation.set(
          lerp(t * 0.3 + i * 0.08, 0, c2s * 0.85 + s2m),
          lerp(t * 0.25 + i * 0.05, 0, s2m),
          0
        );
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      instMesh.rotation.y = lerp(t * 0.14, 0, m2w);

      // 3) Computational Tensor Stack (Act 3)
      intelGroup.visible = wIntel > 0.01;
      intelGroup.scale.setScalar(lerp(0.55, 1.0, wIntel));
      intelGroup.rotation.y = t * 0.18 + p * 1.4;
      conduits.forEach((c, idx) => {
        const pulse = 0.8 + Math.sin(t * 4.5 + idx * 0.6) * 0.35;
        c.scale.set(pulse, 1.0, pulse);
      });

      // 4) Vision Colonnade & Vermilion Horizon Slit (Act 6)
      visionGroup.visible = wVis > 0.01;
      visionGroup.position.y = lerp(-2.4, 0.0, wVis);

      // Ambient particles + dynamic moving key light
      ptCloud.rotation.y = t * 0.05 + p * 0.8;
      keyLight.position.set(Math.sin(t * 0.5 + p * 3.0) * 6, 7, 5);
      vermLight.intensity = 6.5 + wVis * 6.0 + Math.sin(t * 2.0) * 0.6;

      // 5) Continuous One-Take Camera Choreography across 6 Acts
      if (p < 0.18) {
        const u = clamp01(p / 0.18);
        camGoal.set(lerp(-1.4, 1.1, u), lerp(0.15, 0.45, u), lerp(7.8, 5.4, u));
        lookGoal.set(0, 0.15, -0.5);
      } else if (p < 0.35) {
        const u = clamp01((p - 0.18) / 0.17);
        const a = lerp(-0.9, 0.85, u);
        camGoal.set(Math.sin(a) * 8.2, lerp(-0.5, 2.0, u), Math.cos(a) * 8.2);
        lookGoal.set(0, 0, 0);
      } else if (p < 0.54) {
        const u = clamp01((p - 0.35) / 0.19);
        const a = lerp(0.85, -0.95, u);
        camGoal.set(Math.sin(a) * 6.8, lerp(2.2, 0.3, u), Math.cos(a) * 6.8);
        lookGoal.set(0, 0, 0);
      } else if (p < 0.70) {
        const u = clamp01((p - 0.54) / 0.16);
        camGoal.set(lerp(-4.8, 4.4, u), lerp(1.6, 0.9, u), lerp(6.8, 6.2, u));
        lookGoal.set(0, 0, 0);
      } else if (p < 0.84) {
        const u = clamp01((p - 0.70) / 0.14);
        camGoal.set(lerp(5.2, 1.8, u), lerp(4.2, 2.6, u), lerp(7.2, 6.4, u));
        lookGoal.set(0, -1.2, 0);
      } else {
        const u = clamp01((p - 0.84) / 0.16);
        camGoal.set(lerp(1.4, 0, u), lerp(0.9, 0.25, u), lerp(6.4, 3.2, u));
        lookGoal.set(0, lerp(0.4, 1.4, u), -9.5);
      }

      camera.position.lerp(camGoal, 0.085);
      currLook.lerp(lookGoal, 0.095);
      camera.lookAt(currLook);

      renderer.render(scene, camera);

      frameCount++;
      const now = performance.now();
      if (now - fpsLast >= 600) {
        const fps = Math.round((frameCount * 1000) / (now - fpsLast));
        frameCount = 0;
        fpsLast = now;
        const lbl =
          p < 0.18
            ? "01 IDENTITY"
            : p < 0.35
              ? "02 THINKING"
              : p < 0.54
                ? "03 INTELLIGENCE"
                : p < 0.70
                  ? "04 ENGINEERING"
                  : p < 0.84
                    ? "05 RESEARCH"
                    : "06 VISION";
        onStatsRef.current?.(fps, lbl);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#040406] font-mono text-xs text-zinc-400">
        WebGL is unavailable on this device.
      </div>
    );
  }

  return <div ref={hostRef} className="h-full w-full bg-[#040406]" />;
}
