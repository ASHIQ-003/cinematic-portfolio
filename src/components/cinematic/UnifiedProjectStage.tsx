"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import { GPU_BUDGETS, type GpuBudget } from "@/lib/performanceProfile";
import { AdaptiveQualityController } from "@/lib/adaptiveQuality";
import { recordRenderedFrame } from "@/lib/perfMetrics";

export interface UnifiedStageProps {
  /** 0.0 -> 1.0 local progress across all 7 projects (0..1/7 QueueFree, 1/7..2/7 ParityX, ... 6/7..1 OrganBridge) */
  stageProgress: number;
  /** Whether the stage is currently visible in the viewport */
  active: boolean;
  /** Adaptive GPU rendering budget (independent from network speed!) */
  gpuBudget?: GpuBudget;
}

function createStudioEnv(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b1f29);

  const panelGeo = new THREE.PlaneGeometry(14, 14);
  const topPanel = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 7, 2);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  const sidePanel = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1, side: THREE.DoubleSide })
  );
  sidePanel.position.set(-8, 1, 2);
  sidePanel.rotation.y = Math.PI / 2;
  envScene.add(sidePanel);

  const warmPanel = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: 0xff5a36, side: THREE.DoubleSide })
  );
  warmPanel.position.set(8, 0, -4);
  warmPanel.rotation.y = -Math.PI / 2;
  envScene.add(warmPanel);

  const target = pmrem.fromScene(envScene, 0.04);
  panelGeo.dispose();
  (topPanel.material as THREE.Material).dispose();
  (sidePanel.material as THREE.Material).dispose();
  (warmPanel.material as THREE.Material).dispose();
  pmrem.dispose();
  return target.texture;
}

function createBrushedMetalTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#b8c0cc";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = 160 + Math.floor(Math.sin(y * 1.7) * 28 + (y % 5) * 6);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createTerrazzoFloorTex() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#191e28";
    ctx.fillRect(0, 0, 512, 512);
    // Subtle architectural tile seams
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    // Fine terrazzo aggregate flecks
    for (let i = 0; i < 420; i++) {
      const x = (i * 193) % 512;
      const y = (i * 317) % 512;
      ctx.fillStyle = i % 9 === 0 ? "rgba(255,59,29,0.22)" : "rgba(203,213,225,0.10)";
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGridBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#050507";
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    20,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.68
  );
  grad.addColorStop(0, "rgba(255, 59, 29, 0.10)");
  grad.addColorStop(0.55, "rgba(24, 24, 27, 0.35)");
  grad.addColorStop(1, "rgba(5, 5, 7, 0.95)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
  ctx.lineWidth = 1;
  const step = 36;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstepFloat = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export function UnifiedProjectStage({
  stageProgress,
  active,
  gpuBudget = GPU_BUDGETS.high,
}: UnifiedStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const webglHostRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({ stageProgress, active });
  stateRef.current = { stageProgress, active };
  const gpuRef = useRef<GpuBudget>(gpuBudget);
  const lastPropTierRef = useRef(gpuBudget.tier);
  if (lastPropTierRef.current !== gpuBudget.tier) {
    lastPropTierRef.current = gpuBudget.tier;
    gpuRef.current = gpuBudget;
  }

  // 1. SINGLE PERSISTENT WEBGL RENDERER (Pre-bakes QueueFree OPD + TurbofanGuard PBR once at mount)
  useEffect(() => {
    const el = webglHostRef.current;
    if (!el) return;

    let disposed = false;
    let rafId = 0;
    const w = el.clientWidth || 720;
    const h = el.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 60);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }
    renderer.setClearColor(0x050507, 1);
    renderer.domElement.style.background = "#050507";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    const onContextLost = (e: Event) => {
      e.preventDefault();
      renderer.domElement.style.opacity = "0";
    };
    const onContextRestored = () => {
      renderer.domElement.style.opacity = "1";
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gpuRef.current.maxPixelRatio));
    const qualityController = new AdaptiveQualityController(gpuRef.current.tier);
    let lastAppliedDpr = Math.min(window.devicePixelRatio || 1, gpuRef.current.maxPixelRatio);
    const unsubQuality = qualityController.subscribe((nextTier) => {
      const nextGpu = GPU_BUDGETS[nextTier];
      gpuRef.current = nextGpu;
      const targetDpr = Math.min(window.devicePixelRatio || 1, nextGpu.maxPixelRatio);
      if (Math.abs(targetDpr - lastAppliedDpr) > 0.01) {
        lastAppliedDpr = targetDpr;
        renderer.setPixelRatio(targetDpr);
        renderer.setSize(el.clientWidth || w, el.clientHeight || h);
      }
    });
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const envTex = createStudioEnv(renderer);
    scene.environment = envTex;
    renderer.toneMappingExposure = 1.48;

    const disposables: { dispose: () => void }[] = [envTex];

    // Upgraded Cycles-inspired 3-Point Studio + Accent Lighting (modulated dynamically per chapter)
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x111827, 0.85);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.45);
    fillLight.position.set(-7, 3, 5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 2.2);
    rimLight.position.set(-5, 5, -7);
    scene.add(rimLight);
    const accentLight = new THREE.PointLight(0xff3b1d, 7.5, 7.5);
    accentLight.position.set(1.5, 1.0, 0.2);
    scene.add(accentLight);

    // =========================================================================
    // GROUP A: QueueFree 3D Hospital OPD
    // =========================================================================
    const hospitalGroup = new THREE.Group();
    scene.add(hospitalGroup);

    const terrazzoTex = createTerrazzoFloorTex();
    const brushedTex = createBrushedMetalTex();
    disposables.push(terrazzoTex, brushedTex);

    const floorMat = new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.42, metalness: 0.18 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.48, metalness: 0.15 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.34, metalness: 0.38 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1d,
      emissive: 0xff3b1d,
      emissiveIntensity: 1.05,
      roughness: 0.26,
    });
    const patientMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.1 });
    const doctorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.15 });
    const titaniumMatRef = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: brushedTex,
      roughnessMap: brushedTex,
      metalness: 0.82,
      roughness: 0.26,
    });
    disposables.push(floorMat, wallMat, deskMat, glassMat, vermilionMat, patientMat, doctorMat, titaniumMatRef);

    const floorGeo = new THREE.BoxGeometry(7.8, 0.16, 5.4);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.08;
    hospitalGroup.add(floorMesh);
    const grid = new THREE.GridHelper(7.6, 16, 0x3f4656, 0x222630);
    grid.position.y = 0.008;
    hospitalGroup.add(grid);
    disposables.push(floorGeo);

    const recGroup = new THREE.Group();
    const recGeo = new THREE.BoxGeometry(1.15, 0.85, 2.3);
    const rec = new THREE.Mesh(recGeo, deskMat);
    rec.position.set(-2.7, 0.425, -0.55);
    recGroup.add(rec);
    // Reception overhead canopy & architectural columns
    const canopyGeo = new THREE.BoxGeometry(1.4, 0.08, 2.6);
    const canopy = new THREE.Mesh(canopyGeo, wallMat);
    canopy.position.set(-2.7, 1.55, -0.55);
    recGroup.add(canopy);
    const colGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.55, 12);
    [-1.65, 0.55].forEach((cz) => {
      const col = new THREE.Mesh(colGeo, titaniumMatRef);
      col.position.set(-2.15, 0.775, cz);
      recGroup.add(col);
    });
    const kioskGeo = new THREE.BoxGeometry(0.24, 1.15, 0.48);
    const kiosk = new THREE.Mesh(kioskGeo, vermilionMat);
    kiosk.position.set(-2.55, 0.575, 1.05);
    recGroup.add(kiosk);
    hospitalGroup.add(recGroup);
    disposables.push(recGeo, canopyGeo, colGeo, kioskGeo);

    const benchGroup = new THREE.Group();
    const benchGeo = new THREE.BoxGeometry(1.75, 0.24, 0.46);
    const legGeo = new THREE.BoxGeometry(0.08, 0.14, 0.4);
    [-0.95, 0.15, 1.25].forEach((bz) => {
      const bench = new THREE.Mesh(benchGeo, wallMat);
      bench.position.set(-0.6, 0.24, bz);
      benchGroup.add(bench);
      [-1.3, 0.1].forEach((lx) => {
        const leg = new THREE.Mesh(legGeo, deskMat);
        leg.position.set(lx, 0.07, bz);
        benchGroup.add(leg);
      });
    });
    hospitalGroup.add(benchGroup);
    disposables.push(benchGeo, legGeo);

    const baysGroup = new THREE.Group();
    const bayBackGeo = new THREE.BoxGeometry(0.14, 1.55, 1.52);
    const bayGlassGeo = new THREE.BoxGeometry(1.75, 1.25, 0.05);
    const opdDeskGeo = new THREE.BoxGeometry(0.72, 0.54, 1.02);
    const docGeo = new THREE.CapsuleGeometry(0.13, 0.3, 6, 12);
    const lintelGeo = new THREE.BoxGeometry(1.85, 0.08, 4.9);
    const lintel = new THREE.Mesh(lintelGeo, wallMat);
    lintel.position.set(2.35, 1.55, 0);
    baysGroup.add(lintel);
    [-1.65, 0, 1.65].forEach((bz, idx) => {
      const isActive = idx === 1;
      const back = new THREE.Mesh(bayBackGeo, wallMat);
      back.position.set(3.2, 0.775, bz);
      baysGroup.add(back);
      const divTop = new THREE.Mesh(bayGlassGeo, isActive ? vermilionMat : glassMat);
      divTop.position.set(2.35, 0.625, bz - 0.76);
      baysGroup.add(divTop);
      const desk = new THREE.Mesh(opdDeskGeo, isActive ? vermilionMat : deskMat);
      desk.position.set(2.45, 0.27, bz);
      baysGroup.add(desk);
      const doc = new THREE.Mesh(docGeo, doctorMat);
      doc.position.set(2.88, 0.28, bz);
      baysGroup.add(doc);
    });
    hospitalGroup.add(baysGroup);
    disposables.push(bayBackGeo, bayGlassGeo, opdDeskGeo, docGeo, lintelGeo);

    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.1, 0.03, 0.95),
      new THREE.Vector3(-1.3, 0.03, 0.25),
      new THREE.Vector3(0.4, 0.03, -0.35),
      new THREE.Vector3(1.85, 0.03, 0.0),
    ]);
    const tubeGeo = new THREE.TubeGeometry(pathCurve, 40, 0.03, 8, false);
    hospitalGroup.add(new THREE.Mesh(tubeGeo, vermilionMat));
    disposables.push(tubeGeo);

    const capsuleGeo = new THREE.CapsuleGeometry(0.12, 0.28, 6, 12);
    const patients = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.Mesh(capsuleGeo, i === 0 ? vermilionMat : patientMat);
      hospitalGroup.add(m);
      return m;
    });
    disposables.push(capsuleGeo);

    const hospBox = new THREE.Box3().setFromObject(hospitalGroup);
    const hospCenter = hospBox.getCenter(new THREE.Vector3());
    const hospSphere = hospBox.getBoundingSphere(new THREE.Sphere());

    // =========================================================================
    // GROUP B: TurbofanGuard 3D PBR Cutaway
    // =========================================================================
    const engineGroup = new THREE.Group();
    engineGroup.visible = false;
    scene.add(engineGroup);

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: brushedTex,
      roughnessMap: brushedTex,
      metalness: 0.84,
      roughness: 0.24,
    });
    const darkCasingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughnessMap: brushedTex,
      metalness: 0.74,
      roughness: 0.32,
      side: THREE.DoubleSide,
    });
    const steelBladeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: brushedTex,
      roughnessMap: brushedTex,
      metalness: 0.86,
      roughness: 0.20,
    });
    const combustorMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1d,
      emissive: 0xff3b1d,
      emissiveIntensity: 1.9,
      roughness: 0.24,
    });
    disposables.push(titaniumMat, darkCasingMat, steelBladeMat, combustorMat);

    const nacelleProfile = [
      new THREE.Vector2(1.06, 1.45),
      new THREE.Vector2(1.22, 1.32),
      new THREE.Vector2(1.26, 0.2),
      new THREE.Vector2(1.16, -1.1),
      new THREE.Vector2(0.96, -1.65),
      new THREE.Vector2(0.88, -1.65),
      new THREE.Vector2(1.04, -1.05),
      new THREE.Vector2(1.12, 0.2),
      new THREE.Vector2(1.06, 1.45),
    ];
    const nacelleGeo = new THREE.LatheGeometry(nacelleProfile, 48, Math.PI * 0.85, Math.PI * 1.3);
    nacelleGeo.rotateX(Math.PI / 2);
    engineGroup.add(new THREE.Mesh(nacelleGeo, darkCasingMat));
    disposables.push(nacelleGeo);

    const shaftGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.1, 24);
    shaftGeo.rotateX(Math.PI / 2);
    engineGroup.add(new THREE.Mesh(shaftGeo, titaniumMat));
    disposables.push(shaftGeo);

    const noseGroup = new THREE.Group();
    const noseProfile = [
      new THREE.Vector2(0.0, 1.98),
      new THREE.Vector2(0.2, 1.72),
      new THREE.Vector2(0.36, 1.42),
      new THREE.Vector2(0.36, 1.38),
      new THREE.Vector2(0.0, 1.38),
    ];
    const noseGeo = new THREE.LatheGeometry(noseProfile, 32);
    noseGeo.rotateX(Math.PI / 2);
    noseGroup.add(new THREE.Mesh(noseGeo, titaniumMat));
    const ringGeo = new THREE.TorusGeometry(0.34, 0.025, 10, 32);
    const ringMesh = new THREE.Mesh(ringGeo, combustorMat);
    ringMesh.position.z = 1.48;
    noseGroup.add(ringMesh);
    engineGroup.add(noseGroup);
    disposables.push(noseGeo, ringGeo);

    const rotors: THREE.Group[] = [];
    const buildStage = (z: number, hubR: number, bladeLen: number, bladeW: number, count: number, pitch: number, mat: THREE.Material) => {
      const g = new THREE.Group();
      g.position.z = z;
      const hubGeo = new THREE.CylinderGeometry(hubR, hubR, 0.14, 24);
      hubGeo.rotateX(Math.PI / 2);
      g.add(new THREE.Mesh(hubGeo, titaniumMat));
      const bGeo = new THREE.BoxGeometry(bladeW, bladeLen, 0.018);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const blade = new THREE.Mesh(bGeo, mat);
        blade.position.set(Math.cos(a) * (hubR + bladeLen * 0.46), Math.sin(a) * (hubR + bladeLen * 0.46), 0);
        blade.rotation.z = a - Math.PI / 2;
        blade.rotation.y = pitch;
        g.add(blade);
      }
      disposables.push(hubGeo, bGeo);
      engineGroup.add(g);
      rotors.push(g);
      return g;
    };

    const fanGroup = buildStage(1.28, 0.34, 0.68, 0.11, 22, 0.48, titaniumMat);
    buildStage(0.75, 0.32, 0.46, 0.06, 26, 0.35, steelBladeMat);
    buildStage(0.45, 0.3, 0.4, 0.055, 28, 0.35, steelBladeMat);
    buildStage(0.15, 0.28, 0.35, 0.05, 30, 0.35, steelBladeMat);

    const combGeo = new THREE.TorusGeometry(0.46, 0.11, 14, 40);
    const combustor = new THREE.Mesh(combGeo, combustorMat);
    combustor.position.z = -0.35;
    engineGroup.add(combustor);
    disposables.push(combGeo);

    const hpt = buildStage(-0.82, 0.28, 0.38, 0.065, 24, -0.38, steelBladeMat);
    const lpt = buildStage(-1.16, 0.3, 0.5, 0.075, 26, -0.34, titaniumMat);

    const tailGeo = new THREE.ConeGeometry(0.32, 0.85, 28);
    tailGeo.rotateX(-Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, titaniumMat);
    tail.position.z = -1.62;
    engineGroup.add(tail);
    disposables.push(tailGeo);

    // Animated 3D Core Airflow Streamline Particles (Intake -> Combustor -> Exhaust)
    const airCount = 360;
    const airPos = new Float32Array(airCount * 3);
    const airCol = new Float32Array(airCount * 3);
    const airSeed = new Float32Array(airCount);
    for (let i = 0; i < airCount; i++) {
      airSeed[i] = i / airCount;
      airPos[i * 3] = 0;
      airPos[i * 3 + 1] = 0;
      airPos[i * 3 + 2] = 0;
    }
    const airGeo = new THREE.BufferGeometry();
    airGeo.setAttribute("position", new THREE.BufferAttribute(airPos, 3));
    airGeo.setAttribute("color", new THREE.BufferAttribute(airCol, 3));
    const airMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const airflowPts = new THREE.Points(airGeo, airMat);
    engineGroup.add(airflowPts);
    disposables.push(airGeo, airMat);

    const engBox = new THREE.Box3().setFromObject(engineGroup);
    const engCenter = engBox.getCenter(new THREE.Vector3());
    const engSphere = engBox.getBoundingSphere(new THREE.Sphere());

    // =========================================================================
    // BLENDER GLB ASSETS (Async upgrade via GLTFLoader + MeshoptDecoder)
    // Replaces procedural fallback groups seamlessly while preserving all hierarchies
    // =========================================================================
    const gltfLoader = new GLTFLoader();
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    let blHospRoot: THREE.Object3D | null = null;
    let blHospCenter = hospCenter.clone();
    let blHospRadius = hospSphere.radius;
    const blHospZones: { rec?: THREE.Object3D; wait?: THREE.Object3D; bays?: THREE.Object3D } = {};
    const blPatients: THREE.Object3D[] = [];
    const blPatientBaseY: number[] = [];

    let blTurboRoot: THREE.Object3D | null = null;
    let blTurboCenter = engCenter.clone();
    let blTurboRadius = engSphere.radius;
    const blTurboStages: {
      node: THREE.Object3D;
      basePos: THREE.Vector3;
      explodeZ: number;
      spinSpeed: number;
    }[] = [];
    const blCombustorMats: THREE.MeshStandardMaterial[] = [];

    // Phase 7 Blender GLB Asset Handles (ParityX, LoanTrack, ReadLips, FoodBiz, OrganBridge)
    interface GlbHandle {
      root: THREE.Object3D;
      center: THREE.Vector3;
      radius: number;
      refs: Record<string, THREE.Object3D>;
      basePos: Record<string, THREE.Vector3>;
    }
    const loadGlbAsset = (
      url: string,
      wrapRot?: [number, number, number],
      onReady?: (h: GlbHandle) => void
    ) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;
          const refs: Record<string, THREE.Object3D> = {};
          const basePos: Record<string, THREE.Vector3> = {};
          model.traverse((obj) => {
            if (obj.name) {
              refs[obj.name] = obj;
              basePos[obj.name] = obj.position.clone();
            }
            if ((obj as THREE.Mesh).isMesh) {
              const m = (obj as THREE.Mesh).material;
              if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                const sm = m as THREE.MeshStandardMaterial;
                sm.envMapIntensity = 1.45;
                if (sm.name.startsWith("MAT_Layer")) {
                  sm.transparent = true;
                  sm.opacity = 0.34;
                  sm.depthWrite = false;
                }
              }
            }
          });
          const root: THREE.Object3D = wrapRot ? new THREE.Group() : model;
          if (wrapRot) {
            root.rotation.set(wrapRot[0], wrapRot[1], wrapRot[2]);
            root.add(model);
          }
          root.visible = false;
          scene.add(root);
          const box = new THREE.Box3().setFromObject(root);
          const handle: GlbHandle = {
            root,
            center: box.getCenter(new THREE.Vector3()),
            radius: box.getBoundingSphere(new THREE.Sphere()).radius,
            refs,
            basePos,
          };
          onReady?.(handle);
        },
        undefined,
        () => {
          // Non-fatal fallback
        }
      );
    };

    let blParityX: GlbHandle | null = null;
    let blLoanTrack: GlbHandle | null = null;
    let blReadLips: GlbHandle | null = null;
    let blFoodBiz: GlbHandle | null = null;
    let blOrganBridge: GlbHandle | null = null;

    let blReadLipsLowerLip: THREE.Object3D | null = null;
    let blReadLipsLowerBaseY = 0;
    const blReadLipsLowerMarkers: { obj: THREE.Object3D; baseY: number }[] = [];
    let blReadLipsContour: THREE.LineLoop | null = null;
    const blReadLipsBasePts: { x: number; y: number; z: number; isLow: boolean }[] = [];

    loadGlbAsset("/models/parityx_docs.glb", undefined, (h) => { blParityX = h; });
    loadGlbAsset("/models/loantrack_scanner.glb", undefined, (h) => { blLoanTrack = h; });
    loadGlbAsset("/models/readlips_head.glb", undefined, (h) => {
      blReadLips = h;
      // Hide legacy blocky rectangular lips, static lip dots & chunky ROI bars to match v2 bridge seamlessly
      Object.entries(h.refs).forEach(([name, obj]) => {
        if (
          name === "LIP_Upper" ||
          name === "LIP_Lower" ||
          name.startsWith("LM_Lip_") ||
          name.startsWith("ROI_Bar_")
        ) {
          obj.visible = false;
        }
      });

      // Exact glTF Y-up coordinates converted from Blender Z-up (x, y, z) -> (x, z, -y)
      const lipMat = new THREE.MeshStandardMaterial({
        color: 0x17191d,
        metalness: 0.35,
        roughness: 0.28,
        envMapIntensity: 1.5,
      });

      const buildThreeLip = (isUpper: boolean) => {
        const segsU = 32;
        const pts: THREE.Vector3[] = [];
        for (let iu = 0; iu <= segsU; iu++) {
          const u = (iu / segsU) * 2 - 1;
          const x = u * 0.225;
          const taper = Math.sqrt(Math.max(0, 1 - u * u));
          let y: number;
          let z: number;
          if (isUpper) {
            const bow = -0.011 * Math.exp(-Math.pow(u / 0.18, 2)) + 0.016 * Math.exp(-Math.pow((Math.abs(u) - 0.24) / 0.22, 2));
            y = -0.322 + (bow - 0.022 * u * u) * (0.45 + 0.55 * taper);
            z = 0.905 + 0.028 * Math.pow(taper, 1.2);
          } else {
            y = -0.362 - 0.014 * Math.pow(taper, 1.1) + 0.018 * u * u;
            z = 0.905 + 0.032 * Math.pow(taper, 1.2);
          }
          pts.push(new THREE.Vector3(x, y, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 32, isUpper ? 0.024 : 0.028, 12, false);
        geo.scale(1, 0.92, 1.05);
        return new THREE.Mesh(geo, lipMat);
      };

      const upperMesh = buildThreeLip(true);
      const lowerMesh = buildThreeLip(false);
      h.root.add(upperMesh);
      h.root.add(lowerMesh);
      blReadLipsLowerLip = lowerMesh;
      blReadLipsLowerBaseY = lowerMesh.position.y;

      // 16 precision optical landmarks + hairline contour loop matching v2 bridge
      const mVerm = new THREE.MeshBasicMaterial({ color: 0xeb240a });
      const mCyan = new THREE.MeshBasicMaterial({ color: 0x38b8e6 });
      const lmGeo = new THREE.SphereGeometry(0.013, 12, 10);
      const lineVerts: number[] = [];

      for (let i = 0; i < 16; i++) {
        const ang = (2 * Math.PI * i) / 16;
        const u = Math.cos(ang);
        const isUp = Math.sin(ang) >= 0;
        const taper = Math.sqrt(Math.max(0, 1 - u * u));
        const x = u * 0.232;
        const y = isUp
          ? -0.322 + (-0.008 * Math.exp(-Math.pow(u / 0.2, 2)) + 0.015 * Math.exp(-Math.pow((Math.abs(u) - 0.26) / 0.24, 2)) + 0.044 * taper - 0.014 * u * u)
          : -0.360 - (0.052 * taper - 0.014 * u * u);
        const z = 0.946 + 0.022 * taper;
        const dot = new THREE.Mesh(lmGeo, i % 4 === 0 ? mVerm : mCyan);
        dot.position.set(x, y, z);
        h.root.add(dot);
        blReadLipsBasePts.push({ x, y, z, isLow: !isUp });
        if (!isUp) blReadLipsLowerMarkers.push({ obj: dot, baseY: y });
        lineVerts.push(x, y, z);
      }

      const loopGeo = new THREE.BufferGeometry();
      loopGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
      const loopMat = new THREE.LineBasicMaterial({ color: 0xe02e0f, transparent: true, opacity: 0.82 });
      blReadLipsContour = new THREE.LineLoop(loopGeo, loopMat);
      h.root.add(blReadLipsContour);

      // 4 hairline machine-vision ROI corner brackets (matching v2 Blender reticle)
      const brMat = new THREE.LineBasicMaterial({ color: 0xe6240a, transparent: true, opacity: 0.9 });
      const x0 = -0.34, x1 = 0.34, y0 = -0.49, y1 = -0.19, bz = 0.975, arm = 0.068;
      const bracketPaths = [
        [x0, y1 - arm, bz, x0, y1, bz, x0 + arm, y1, bz],
        [x1 - arm, y1, bz, x1, y1, bz, x1, y1 - arm, bz],
        [x1, y0 + arm, bz, x1, y0, bz, x1 - arm, y0, bz],
        [x0 + arm, y0, bz, x0, y0, bz, x0, y0 + arm, bz],
      ];
      bracketPaths.forEach((arr) => {
        const bg = new THREE.BufferGeometry();
        bg.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
        h.root.add(new THREE.Line(bg, brMat));
      });
    });
    const blFoodPanels: { mesh: THREE.Mesh; baseY: number }[] = [];
    loadGlbAsset("/models/foodbiz_kitchen.glb", undefined, (h) => {
      blFoodBiz = h;
      // Hide legacy blocky NODE_* boxes so live WebGL displays the exact same BASIC / STATE / CENTRAL glass panels
      ["NODE_Basic", "NODE_State", "NODE_Central"].forEach((nm) => {
        if (h.refs[nm]) h.refs[nm].visible = false;
      });
      const texLoader = new THREE.TextureLoader();
      const specs = [
        { key: "basic", x: -1.85, y: 2.95, z: 0.25 },
        { key: "state", x: 0.0, y: 3.25, z: 0.25 },
        { key: "central", x: 1.85, y: 3.55, z: 0.25 },
      ];
      specs.forEach((sp) => {
        const tex = texLoader.load(`/images/foodbiz/panel_${sp.key}.png`);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.98,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.48), mat);
        mesh.position.set(sp.x, sp.y, sp.z);
        h.root.add(mesh);
        blFoodPanels.push({ mesh, baseY: sp.y });
      });
    });
    let blOrganHeroAmb: THREE.Object3D | null = null;
    loadGlbAsset("/models/organbridge_city.glb", undefined, (h) => {
      blOrganBridge = h;
      // Hide legacy floating routes, tiny ambulance box, and blocks obstructing the arterial corridor
      Object.entries(h.refs).forEach(([name, obj]) => {
        if (
          name.startsWith("ROUTE_") ||
          name.startsWith("AMB_") ||
          name === "CITY_Block_09" ||
          name === "CITY_Block_10"
        ) {
          obj.visible = false;
        }
      });

      // Procedural arterial road & dashed lane markings canvas texture (matches v2 Blender deck)
      const roadCv = document.createElement("canvas");
      roadCv.width = 512;
      roadCv.height = 384;
      const rctx = roadCv.getContext("2d");
      if (rctx) {
        rctx.fillStyle = "#0e1117";
        rctx.fillRect(0, 0, 512, 384);
        for (let gx = 48; gx < 512; gx += 80) {
          rctx.fillStyle = "#181c23";
          rctx.fillRect(gx - 9, 0, 18, 384);
          rctx.fillStyle = "#586678";
          for (let y = 6; y < 384; y += 18) rctx.fillRect(gx - 1, y, 2, 9);
        }
        for (let gy = 48; gy < 384; gy += 80) {
          rctx.fillStyle = "#181c23";
          rctx.fillRect(0, gy - 10, 512, 20);
          rctx.fillStyle = "#586678";
          for (let x = 6; x < 512; x += 18) rctx.fillRect(x, gy - 1, 9, 2);
        }
        const hy = 192;
        rctx.fillStyle = "#20242c";
        rctx.fillRect(0, hy - 19, 512, 38);
        rctx.fillStyle = "#8c98a8";
        rctx.fillRect(0, hy - 19, 512, 2);
        rctx.fillRect(0, hy + 17, 512, 2);
        rctx.fillStyle = "#e2e8f0";
        for (let x = 8; x < 512; x += 22) rctx.fillRect(x, hy - 1, 11, 2);
      }
      const roadTex = new THREE.CanvasTexture(roadCv);
      roadTex.colorSpace = THREE.SRGBColorSpace;
      const plinth = h.refs.CITY_Plinth as THREE.Mesh | undefined;
      if (plinth && plinth.isMesh) {
        plinth.material = new THREE.MeshStandardMaterial({
          map: roadTex,
          roughness: 0.62,
          metalness: 0.15,
          envMapIntensity: 1.0,
        });
      }

      // Subtle warm/cool illuminated building facade window grid (matches v2 Blender skyline)
      const winCv = document.createElement("canvas");
      winCv.width = 128;
      winCv.height = 256;
      const wctx = winCv.getContext("2d");
      if (wctx) {
        wctx.fillStyle = "#10141b";
        wctx.fillRect(0, 0, 128, 256);
        for (let row = 9; row < 245; row += 14) {
          for (let col = 9; col < 119; col += 16) {
            const hash = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
            const frac = hash - Math.floor(hash);
            if (frac < 0.36) {
              wctx.fillStyle = frac < 0.16 ? "#f0c686" : "#76b6e4";
            } else {
              wctx.fillStyle = "#181e28";
            }
            wctx.fillRect(col, row, 7, 6);
          }
        }
      }
      const winTex = new THREE.CanvasTexture(winCv);
      winTex.colorSpace = THREE.SRGBColorSpace;
      winTex.wrapS = THREE.RepeatWrapping;
      winTex.wrapT = THREE.RepeatWrapping;
      winTex.repeat.set(1, 2);
      const winMat = new THREE.MeshStandardMaterial({
        map: winTex,
        emissiveMap: winTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.05,
        roughness: 0.38,
        metalness: 0.25,
      });
      Object.entries(h.refs).forEach(([name, obj]) => {
        if (name.startsWith("CITY_Block_") && (obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).material = winMat;
        }
      });

      // Glowing red rooftop hospital '+' crosses matching v2 Blender landmarks
      const crossMat = new THREE.MeshBasicMaterial({ color: 0xf52914 });
      const addCross = (x: number, y: number, z: number) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.08), crossMat));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.28), crossMat));
        h.root.add(g);
      };
      addCross(-2.55, 1.48, 1.14);
      addCross(2.45, 1.72, -1.05);

      // Ground-level road-locked glowing cyan emergency corridor (matches v2 Blender spline)
      const roadCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.55, 0.04, 1.14),
        new THREE.Vector3(-1.50, 0.04, 0.10),
        new THREE.Vector3(0.00, 0.04, 0.10),
        new THREE.Vector3(1.40, 0.04, 0.10),
        new THREE.Vector3(2.45, 0.04, -1.05),
      ]);
      const tubeGeo = new THREE.TubeGeometry(roadCurve, 40, 0.032, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: 0x33ccf5 });
      h.root.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Matching Hero Sculpted Ambulance driving cleanly along the ground-level road corridor
      const ambGrp = new THREE.Group();
      const mWhite = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.28, metalness: 0.15 });
      const mGlass = new THREE.MeshStandardMaterial({ color: 0x0d141f, roughness: 0.1, metalness: 0.8 });
      const mDark = new THREE.MeshStandardMaterial({ color: 0x111419, roughness: 0.6 });
      const mRed = new THREE.MeshBasicMaterial({ color: 0xf2240f });
      const mBlue = new THREE.MeshBasicMaterial({ color: 0x2eb8ff });
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.24), mWhite);
      cabin.position.set(-0.08, 0.16, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.22), mWhite);
      cab.position.set(0.24, 0.12, 0);
      const stL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.01), mRed);
      stL.position.set(-0.08, 0.15, 0.122);
      const stR = stL.clone();
      stR.position.z = -0.122;
      const ws = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.19), mGlass);
      ws.position.set(0.31, 0.16, 0);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), mRed);
      barR.position.set(0.08, 0.29, 0.045);
      const barB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), mBlue);
      barB.position.set(0.08, 0.29, -0.045);
      ambGrp.add(cabin, cab, stL, stR, ws, barR, barB);
      [-0.18, 0.22].forEach((wx) => {
        [-0.12, 0.12].forEach((wz) => {
          const wh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.035), mDark);
          wh.position.set(wx, 0.045, wz);
          ambGrp.add(wh);
        });
      });
      h.root.add(ambGrp);
      blOrganHeroAmb = ambGrp;
    });

    const organRouteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.55, 0.03, 1.14),
      new THREE.Vector3(-1.50, 0.03, 0.10),
      new THREE.Vector3(0.00, 0.03, 0.10),
      new THREE.Vector3(1.40, 0.03, 0.10),
      new THREE.Vector3(2.45, 0.03, -1.05),
    ]);

    // 1) Load QueueFree OPD Blender GLB (204 KB meshopt)
    gltfLoader.load(
      "/models/queuefree_opd.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((obj) => {
          if (obj.name === "ZONE_Reception") blHospZones.rec = obj;
          if (obj.name === "ZONE_WaitingLounge") blHospZones.wait = obj;
          if (obj.name === "ZONE_ConsultationBays") blHospZones.bays = obj;
          if (/^PATIENT_0[1-6]$/.test(obj.name)) {
            blPatients.push(obj);
            blPatientBaseY.push(obj.position.y);
          }
          if ((obj as THREE.Mesh).isMesh) {
            const m = (obj as THREE.Mesh).material;
            if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const sm = m as THREE.MeshStandardMaterial;
              if (sm.name === "MAT_PartitionGlass") {
                sm.transparent = true;
                sm.opacity = 0.24;
                sm.depthWrite = false;
              }
            }
          }
        });
        model.visible = false;
        scene.add(model);
        const box = new THREE.Box3().setFromObject(model);
        blHospCenter = box.getCenter(new THREE.Vector3());
        blHospRadius = box.getBoundingSphere(new THREE.Sphere()).radius;
        blHospRoot = model;
        hospitalGroup.visible = false;
      },
      undefined,
      () => {
        // Silent fallback keeps procedural hospitalGroup active if GLB fails
      }
    );

    // 2) Load TurbofanGuard Cutaway Blender GLB (178 KB meshopt)
    gltfLoader.load(
      "/models/turbofan_guard.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const stageSpecs: Record<string, { explodeZ: number; spinSpeed: number }> = {
          STAGE_NoseSpinner: { explodeZ: 1.55, spinSpeed: 1.35 },
          STAGE_Fan: { explodeZ: 0.92, spinSpeed: 1.35 },
          STAGE_LPC: { explodeZ: 0.36, spinSpeed: 1.85 },
          STAGE_HPC: { explodeZ: -0.08, spinSpeed: 2.85 },
          STAGE_Combustor: { explodeZ: -0.62, spinSpeed: 0.0 },
          STAGE_HPT: { explodeZ: -1.16, spinSpeed: -2.85 },
          STAGE_LPT: { explodeZ: -1.68, spinSpeed: -1.85 },
          STAGE_ExhaustCone: { explodeZ: -2.28, spinSpeed: 0.0 },
        };

        // Use ZYX Euler order so (0, +PI/2, +PI/2) faces the frontal intake straight toward +Z (matching
        // LoanTrack->Turbofan v2 Frame 89), and (0, 0, +PI/2) shows the classic side-facing cutaway.
        const wrapper = new THREE.Group();
        wrapper.rotation.order = "ZYX";
        wrapper.rotation.set(0, 0, Math.PI * 0.5);
        wrapper.add(model);

        model.traverse((obj) => {
          const spec = stageSpecs[obj.name];
          if (spec) {
            blTurboStages.push({
              node: obj,
              basePos: obj.position.clone(),
              explodeZ: spec.explodeZ,
              spinSpeed: spec.spinSpeed,
            });
          }
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && mat.isMeshStandardMaterial) {
              mat.envMapIntensity = 2.35;
              mat.needsUpdate = true;
            }
            if (mat && mat.name === "MAT_CombustorIncandescent") {
              blCombustorMats.push(mat);
            }
          }
        });

        wrapper.visible = false;
        scene.add(wrapper);
        const box = new THREE.Box3().setFromObject(wrapper);
        blTurboCenter = box.getCenter(new THREE.Vector3());
        blTurboRadius = box.getBoundingSphere(new THREE.Sphere()).radius;
        blTurboRoot = wrapper;
        engineGroup.visible = false;
      },
      undefined,
      () => {
        // Silent fallback keeps procedural engineGroup active if GLB fails
      }
    );

    let vw = w;
    let vh = h;
    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth;
      const nh = el.clientHeight;
      if (nw < 2 || nh < 2) return;
      vw = nw;
      vh = nh;
      renderer.setSize(vw, vh);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    const clock = new THREE.Clock();
    const camGoalPos = new THREE.Vector3(0, 3, 9);
    const camGoalLook = new THREE.Vector3(0, 0, 0);
    const camCurrLook = new THREE.Vector3(0, 0, 0);
    let camInitialized = false;
    let targetFov = 34;

    // Shared 3D Vermilion "I" Match-Cut Seam Beam (bridges consecutive GLB chapters inside WebGL)
    const iBeamGeo = new THREE.BoxGeometry(0.055, 5.2, 0.055);
    const iBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff3b1d,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const iBeamMesh = new THREE.Mesh(iBeamGeo, iBeamMat);
    iBeamMesh.renderOrder = 999;
    camera.add(iBeamMesh);
    scene.add(camera);
    disposables.push(iBeamGeo, iBeamMat);

    const lightingProfiles: {
      exp: number; hemi: number; key: number; fill: number; rim: number;
      accent: number; keyCol: number; rimCol: number; accentCol: number;
    }[] = [
      // 0: QueueFree — Clinical architectural daylight
      { exp: 1.24, hemi: 0.78, key: 2.35, fill: 1.15, rim: 1.45, accent: 5.5, keyCol: 0xf8fafc, rimCol: 0xbae6fd, accentCol: 0xff5733 },
      // 1: ParityX — Editorial inspection matched to Blender bridge luminance
      { exp: 1.02, hemi: 0.48, key: 1.85, fill: 0.78, rim: 1.45, accent: 6.2, keyCol: 0xfff7ed, rimCol: 0x93c5fd, accentCol: 0xff3b1d },
      // 2: LoanTrack — High-contrast forensic scanner matched to ParityX->LoanTrack v4
      { exp: 1.06, hemi: 0.50, key: 2.00, fill: 0.88, rim: 2.15, accent: 8.2, keyCol: 0xf1f5f9, rimCol: 0x38bdf8, accentCol: 0xff3b1d },
      // 3: TurbofanGuard — Aerospace metallic studio
      { exp: 1.44, hemi: 0.72, key: 3.35, fill: 1.40, rim: 2.75, accent: 9.0, keyCol: 0xffffff, rimCol: 0x93c5fd, accentCol: 0xff3b1d },
      // 4: ReadLips — Dark graphite sculpture with crisp optical cyan/vermilion rim matching v2 bridge
      { exp: 1.06, hemi: 0.36, key: 1.85, fill: 0.65, rim: 2.65, accent: 8.8, keyCol: 0xf0f4f8, rimCol: 0x52c7f7, accentCol: 0xff3b1d },
      // 5: FoodBiz AI — Warm culinary bistro + cool regulatory panel uplight
      { exp: 1.24, hemi: 0.62, key: 2.45, fill: 1.05, rim: 1.95, accent: 7.0, keyCol: 0xffedd5, rimCol: 0x93c5fd, accentCol: 0xff6b35 },
      // 6: OrganBridge — Nocturnal urban helicopter sweep matching v2 Blender bridge
      { exp: 1.28, hemi: 0.48, key: 2.15, fill: 0.84, rim: 2.85, accent: 9.8, keyCol: 0xe0f2fe, rimCol: 0x38bdf8, accentCol: 0xff3b1d },
    ];
    const tmpKeyCol = new THREE.Color();
    const tmpRimCol = new THREE.Color();
    const tmpAccCol = new THREE.Color();

    // Adaptive render pacing: cap WebGL to steady 30 FPS on constrained/mobile GPUs (uncapped on desktop high)
    let lastRenderMs = 0;
    let lastObservedMs = 0;

    const tick = (nowMs = performance.now()) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !stateRef.current.active) {
        qualityController.resetClock();
        lastObservedMs = 0;
        return;
      }
      const minIntervalMs = gpuRef.current.tier === "high" ? 0 : 1000 / 30;
      if (minIntervalMs > 0 && nowMs - lastRenderMs < minIntervalMs - 1) return;
      const frameIntervalMs = lastObservedMs > 0 ? nowMs - lastObservedMs : 0;
      lastObservedMs = nowMs;
      lastRenderMs = nowMs;
      const workStartMs = performance.now();
      // Dynamically adjust particle draw count without rebuilding geometry
      airGeo.setDrawRange(0, Math.round(airCount * gpuRef.current.particleScale));

      const sp = stateRef.current.stageProgress;
      const idxF = sp * 7; // 0..1 QueueFree, 1..2 ParityX, 2..3 LoanTrack, 3..4 Turbofan, 4..5 ReadLips, 5..6 FoodBiz, 6..7 OrganBridge
      const chapIdx = Math.min(6, Math.max(0, Math.floor(idxF)));
      const lp = clamp01(idxF - chapIdx);

      // Smoothly interpolate lighting identity across chapters
      const prof = lightingProfiles[chapIdx];
      renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, prof.exp, 0.08);
      hemiLight.intensity = lerp(hemiLight.intensity, prof.hemi, 0.08);
      keyLight.intensity = lerp(keyLight.intensity, prof.key, 0.08);
      fillLight.intensity = lerp(fillLight.intensity, prof.fill, 0.08);
      rimLight.intensity = lerp(rimLight.intensity, prof.rim, 0.08);
      accentLight.intensity = lerp(accentLight.intensity, prof.accent, 0.08);
      keyLight.color.lerp(tmpKeyCol.setHex(prof.keyCol), 0.08);
      rimLight.color.lerp(tmpRimCol.setHex(prof.rimCol), 0.08);
      accentLight.color.lerp(tmpAccCol.setHex(prof.accentCol), 0.08);

      const t = clock.getElapsedTime();
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const minFov = Math.min(vFov, hFov);

      // Reset root offsets deterministically before rendering so reverse scrolling is 100% artifact-free
      if (blParityX) {
        blParityX.root.visible = false;
        blParityX.root.position.set(0, 0, 0);
      }
      if (blLoanTrack) {
        blLoanTrack.root.visible = false;
        blLoanTrack.root.position.set(0, 0, 0);
      }
      if (blTurboRoot) {
        blTurboRoot.visible = false;
        blTurboRoot.position.set(0, 0, 0);
        blTurboRoot.rotation.set(0, 0, Math.PI * 0.5);
        blTurboRoot.scale.set(1, 1, 1);
      }
      if (blReadLips) {
        blReadLips.root.visible = false;
        blReadLips.root.position.set(0, 0, 0);
        blReadLips.root.scale.set(1, 1, 1);
      }
      if (blHospRoot) blHospRoot.visible = false;
      hospitalGroup.visible = false;
      engineGroup.visible = false;
      if (blFoodBiz) blFoodBiz.root.visible = false;
      if (blOrganBridge) blOrganBridge.root.visible = false;

      // Calibrated 1:1 Cycles bridge windows across ALL 6 seams (matches Blender 33.1mm / vFov=34°)
      const inQueueToParity = Boolean(blHospRoot && blParityX && idxF >= 0.88 && idxF <= 1.12);
      const inParityBridge = Boolean(blParityX && blLoanTrack && idxF >= 1.88 && idxF <= 2.12);
      const inLoanToTurbo = Boolean(blLoanTrack && blTurboRoot && idxF >= 2.88 && idxF <= 3.12);
      const inTurboToLips = Boolean(blTurboRoot && blReadLips && idxF >= 3.88 && idxF <= 4.12);
      const inLipsToFood = Boolean(blReadLips && blFoodBiz && idxF >= 4.88 && idxF <= 5.12);
      const inFoodToOrgan = Boolean(blFoodBiz && blOrganBridge && idxF >= 5.88 && idxF <= 6.12);

      // v1.1 P0: Unique motivated 3D match-cut transition envelopes per seam (all 6 now use Blender Cycles bridges!)
      const seamOut = smoothstepFloat(0.88, 1.0, lp);
      const seamIn = 1 - smoothstepFloat(0.0, 0.12, lp);
      const inAnyBridge = inQueueToParity || inParityBridge || inLoanToTurbo || inTurboToLips || inLipsToFood || inFoodToOrgan;
      const seamDip =
        inAnyBridge
          ? 0
          : chapIdx > 0 || lp > 0.5
            ? Math.max(seamIn * (chapIdx > 0 ? 1 : 0), seamOut * (chapIdx < 6 ? 1 : 0))
            : 0;
      iBeamMat.opacity = 0;
      renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, prof.exp * (1 - seamDip * 0.22), 0.14);

      // Matched lens FOV breathing across seams (preserves focal energy from outgoing -> incoming shot)
      targetFov = chapIdx === 3 ? 34 - Math.sin(lp * Math.PI) * 5.2 : chapIdx === 4 ? 30 : 34;
      if (!inAnyBridge) {
        if (seamIn > 0.01 && chapIdx > 0) targetFov += seamIn * 4.5;
        if (seamOut > 0.01 && chapIdx < 6) targetFov -= seamOut * 3.5;
      }

      if (inQueueToParity && blHospRoot && blParityX) {
        if (idxF < 1.0) {
          blHospRoot.visible = true;
          camGoalPos.set(2.8, 3.8, 4.6);
          camGoalLook.set(0.4, 0.9, -0.8);
        } else {
          blParityX.root.visible = true;
          camGoalPos.set(0, 3.45, 4.8);
          camGoalLook.set(0, 0.22, 0);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (inLipsToFood && blReadLips && blFoodBiz) {
        if (idxF < 5.0) {
          blReadLips.root.visible = true;
          camGoalPos.set(0, 0.08, 4.45);
          camGoalLook.set(0, -0.08, 0.15);
        } else {
          blFoodBiz.root.visible = true;
          camGoalPos.set(0.8, 4.0, 6.4);
          camGoalLook.set(0, 1.8, 0.1);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (inLoanToTurbo && blLoanTrack && blTurboRoot) {
        // Hold exact calibrated frontal intake camera, orientation & FOV behind LoanTrack->Turbofan v2 Frame 89
        if (idxF < 3.0) {
          blLoanTrack.root.visible = true;
          camGoalPos.set(0, 3.2, 5.1);
          camGoalLook.set(0, 0.28, 0);
        } else {
          blTurboRoot.visible = true;
          blTurboRoot.rotation.set(0, Math.PI * 0.5, Math.PI * 0.5);
          camGoalPos.set(0, 0.35, 5.8);
          camGoalLook.set(0, 0, 0.5);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (inFoodToOrgan && blFoodBiz && blOrganBridge) {
        // Hold exact calibrated low-angle ambulance tracking shot behind FoodBiz->OrganBridge v2 Frame 89
        if (idxF < 6.0) {
          blFoodBiz.root.visible = true;
          camGoalPos.set(2.2, 4.4, 6.8);
          camGoalLook.set(0, 1.4, 0);
        } else {
          blOrganBridge.root.visible = true;
          const pt89 = organRouteCurve.getPointAt(0.62);
          const tan89 = organRouteCurve.getTangentAt(0.62);
          if (blOrganHeroAmb) {
            blOrganHeroAmb.position.copy(pt89);
            blOrganHeroAmb.rotation.y = Math.atan2(-tan89.z, tan89.x);
          }
          camGoalPos.set(
            pt89.x - tan89.x * 2.15,
            pt89.y + 1.05,
            pt89.z - tan89.z * 2.15 + 0.95
          );
          camGoalLook.set(pt89.x + 0.35, pt89.y + 0.18, pt89.z - 0.1);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (inParityBridge && blParityX && blLoanTrack) {
        // Hold exact calibrated camera & FOV behind the Blender bridge so entry/exit handoffs match 1:1 with zero jump
        if (idxF < 2.0) {
          blParityX.root.visible = true;
          camGoalPos.set(0, 3.45, 4.8);
          camGoalLook.set(0, 0.22, 0);
        } else {
          blLoanTrack.root.visible = true;
          camGoalPos.set(0, 3.2, 5.1);
          camGoalLook.set(0, 0.28, 0);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (inTurboToLips && blTurboRoot && blReadLips) {
        // Hold exact calibrated camera & FOV behind the Turbofan->ReadLips v1 Blender bridge (zero entry/exit jump)
        if (idxF < 4.0) {
          blTurboRoot.visible = true;
          camGoalPos.set(0, 0.35, 5.8);
          camGoalLook.set(0, 0, 0.5);
        } else {
          blReadLips.root.visible = true;
          camGoalPos.set(0, 0.08, 4.45);
          camGoalLook.set(0, -0.08, 0.15);
        }
        targetFov = 34;
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = 34;
        camera.updateProjectionMatrix();
      } else if (chapIdx === 0) {
        accentLight.position.set(2.3, 1.5, 0);

        const qProg = clamp01(idxF);
        if (blHospRoot) {
          blHospRoot.visible = true;

          // Beat 1 (0..0.22): Architectural assembly with subtle mechanical overshoot settle
          const easeOutBack = (x: number) => {
            const c = 1.70158;
            return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
          };
          if (blHospZones.rec) blHospZones.rec.scale.y = Math.max(0.02, easeOutBack(clamp01(qProg / 0.16)));
          if (blHospZones.wait) blHospZones.wait.scale.y = Math.max(0.02, easeOutBack(clamp01((qProg - 0.05) / 0.18)));
          if (blHospZones.bays) blHospZones.bays.scale.y = Math.max(0.02, easeOutBack(clamp01((qProg - 0.10) / 0.20)));

          // Sculpted patients actively patrol forward across the OPD corridor tied to chapter progress
          blPatients.forEach((pNode, pi) => {
            const stride = Math.sin(qProg * Math.PI * 10 + pi * 1.4);
            pNode.position.y = blPatientBaseY[pi] + Math.abs(stride) * 0.042;
            pNode.rotation.z = stride * 0.05;
          });

          // Immersive QueueFree Camera: overview -> low-angle QR check-in -> corridor glide -> active OPD-02 bay
          targetFov = 34 - Math.sin(qProg * Math.PI) * 5.0;
          const baseDist = (blHospRadius / Math.sin(minFov / 2)) * 0.86;
          const kioskBeat = smoothstepFloat(0.14, 0.38, qProg);
          const bayBeat = smoothstepFloat(0.54, 0.88, qProg);
          const dist = lerp(lerp(baseDist * 0.98, baseDist * 0.62, kioskBeat), baseDist * 0.58, bayBeat);
          const dir = new THREE.Vector3(
            lerp(lerp(0.58, -0.48, kioskBeat), 0.72, bayBeat),
            lerp(lerp(0.52, 0.24, kioskBeat), 0.22, bayBeat),
            lerp(lerp(0.68, 0.76, kioskBeat), 0.56, bayBeat)
          ).normalize();
          camGoalPos.copy(blHospCenter).addScaledVector(dir, dist);
          camGoalLook.set(
            lerp(lerp(blHospCenter.x, blHospCenter.x - 1.8, kioskBeat), blHospCenter.x + 1.65, bayBeat),
            blHospCenter.y + 0.15,
            blHospCenter.z
          );
        } else {
          hospitalGroup.visible = true;
          const recScale = clamp01(qProg / 0.25);
          const benchScale = clamp01((qProg - 0.12) / 0.25);
          const bayScale = clamp01((qProg - 0.22) / 0.28);
          recGroup.scale.y = Math.max(0.02, recScale);
          benchGroup.scale.y = Math.max(0.02, benchScale);
          baysGroup.scale.y = Math.max(0.02, bayScale);
          patients.forEach((pMesh, idx) => {
            const u = (t * 0.16 + idx * (1 / 6)) % 1;
            const pt = pathCurve.getPointAt(u);
            pMesh.position.set(pt.x, 0.28 + Math.abs(Math.sin(t * 5 + idx)) * 0.03, pt.z);
            pMesh.visible = qProg > 0.28;
          });
          const baseDist = (hospSphere.radius / Math.sin(minFov / 2)) * 0.88;
          const push = smoothstepFloat(0.15, 0.72, qProg);
          const dist = lerp(baseDist * 1.05, baseDist * 0.64, push);
          const dir = new THREE.Vector3(
            lerp(-0.38, 0.72, qProg),
            lerp(0.70, 0.26, qProg),
            lerp(0.74, 0.54, qProg)
          ).normalize();
          camGoalPos.copy(hospCenter).addScaledVector(dir, dist);
          camGoalLook.set(
            lerp(hospCenter.x - 0.5, hospCenter.x + 1.25, push),
            hospCenter.y + 0.28,
            hospCenter.z
          );
        }
      } else if (chapIdx === 1 && blParityX) {
        // 02 · PARITYX (Controlled inspection shot -> Hungarian alignment snap -> macro push-in to Equation 3.2 drift)
        blParityX.root.visible = true;
        const alignSnap = smoothstepFloat(0.18, 0.56, lp);
        accentLight.position.set(lerp(-0.8, 1.35, alignSnap), 0.75 + Math.sin(t * 2.1) * 0.12, 0.25);
        const frame = blParityX.refs.FRAME_Discrepancy;
        if (frame && blParityX.basePos.FRAME_Discrepancy) {
          frame.position.y = blParityX.basePos.FRAME_Discrepancy.y + Math.sin(t * 2.6) * 0.035;
          frame.scale.setScalar(1 + Math.sin(alignSnap * Math.PI) * 0.08);
        }
        [0, 1, 2].forEach((gi) => {
          const nm = `TOKEN_Glyph_${gi}`;
          const tk = blParityX?.refs[nm];
          if (tk && blParityX?.basePos[nm]) {
            const drift = (1 - alignSnap) * (gi % 2 === 0 ? -0.18 : 0.18);
            tk.position.x = blParityX.basePos[nm].x + drift;
            tk.position.y = blParityX.basePos[nm].y + Math.sin(t * 2.2 + gi * 1.1) * 0.055;
            tk.rotation.y = (1 - alignSnap) * 0.45 + t * (0.3 + gi * 0.12);
          }
        });
        const baseDist = (blParityX.radius / Math.sin(minFov / 2)) * 0.90;
        const zoom = smoothstepFloat(0.28, 0.76, lp);
        const dist = lerp(baseDist * 0.98, baseDist * 0.58, zoom);
        const cx = lerp(blParityX.center.x, blParityX.center.x + 1.02, zoom);
        // Smoothly release from QueueFree->ParityX Frame 89 (0, 3.45, 4.8) & lock into ParityX->LoanTrack Frame 0
        const bridgeExit = smoothstepFloat(0.12, 0.36, lp);
        const bridgeEntry = smoothstepFloat(0.64, 0.88, lp);
        const rawPosX = cx + Math.sin(lerp(-0.18, 0.12, lp)) * dist * 0.28;
        const rawPosY = blParityX.center.y + lerp(0.74, 0.64, zoom) * dist;
        const rawPosZ = blParityX.center.z + lerp(0.66, 0.58, zoom) * dist;
        const outPosX = lerp(0, rawPosX, bridgeExit);
        const outPosY = lerp(3.45, rawPosY, bridgeExit);
        const outPosZ = lerp(4.8, rawPosZ, bridgeExit);
        const outLookX = lerp(0, cx, bridgeExit);
        const outLookY = lerp(0.22, blParityX.center.y + 0.14, bridgeExit);
        const outLookZ = lerp(0, blParityX.center.z - zoom * 0.16, bridgeExit);
        camGoalPos.set(
          lerp(outPosX, 0, bridgeEntry),
          lerp(outPosY, 3.45, bridgeEntry),
          lerp(outPosZ, 4.8, bridgeEntry)
        );
        camGoalLook.set(
          lerp(outLookX, 0, bridgeEntry),
          lerp(outLookY, 0.22, bridgeEntry),
          lerp(outLookZ, 0, bridgeEntry)
        );
      } else if (chapIdx === 2 && blLoanTrack) {
        // 03 · LOANTRACK (Scroll-coupled optical flatbed scan sweep + sequential OCR layer lift — fully reversible!)
        blLoanTrack.root.visible = true;
        const scanSweep = lerp(-1.35, 1.35, smoothstepFloat(0.08, 0.88, lp));
        const gantry = blLoanTrack.refs.SCAN_Gantry;
        if (gantry && blLoanTrack.basePos.SCAN_Gantry) {
          gantry.position.z = blLoanTrack.basePos.SCAN_Gantry.z + scanSweep;
        }
        accentLight.position.set(0.0, 0.85, scanSweep);
        ["LAYER_Header", "LAYER_LineItems", "LAYER_TotalAudit", "LAYER_HashStamp"].forEach((nm, i) => {
          const ly = blLoanTrack?.refs[nm];
          if (ly && blLoanTrack?.basePos[nm]) {
            const lift = smoothstepFloat(0.14 + i * 0.12, 0.34 + i * 0.12, lp);
            ly.position.y = blLoanTrack.basePos[nm].y + lift * (0.16 + i * 0.14) + Math.sin(t * 1.8 + i) * 0.018;
          }
        });
        const baseDist = (blLoanTrack.radius / Math.sin(minFov / 2)) * 0.90;
        const angle = lerp(-0.54, 0.46, lp);
        const dist = baseDist * lerp(0.96, 0.78, Math.sin(lp * Math.PI));
        // Smoothly release from exact Blender bridge Frame 59 pose over lp ∈ [0.12, 0.36] (zero exit jump)
        const bridgeExit = smoothstepFloat(0.12, 0.36, lp);
        const rawPosX = blLoanTrack.center.x + Math.sin(angle) * dist * 0.72;
        const rawPosY = blLoanTrack.center.y + lerp(0.68, 0.52, lp) * dist;
        const rawPosZ = blLoanTrack.center.z + Math.cos(angle) * dist * 0.76;
        camGoalPos.set(
          lerp(0, rawPosX, bridgeExit),
          lerp(3.2, rawPosY, bridgeExit),
          lerp(5.1, rawPosZ, bridgeExit)
        );
        camGoalLook.set(
          lerp(0, blLoanTrack.center.x, bridgeExit),
          lerp(0.28, blLoanTrack.center.y + 0.22, bridgeExit),
          lerp(0, blLoanTrack.center.z, bridgeExit)
        );
      } else if (chapIdx === 3) {
        accentLight.position.set(0, 0, -0.35);

        // 6-Beat TurbofanGuard Choreography (0..1 across chapter):
        const cp = clamp01(idxF - 3);
        // Delay axial explosion until after intake handoff completes so the engine opens naturally
        const explodeCurve = smoothstepFloat(0.30, 0.52, cp) * (1 - smoothstepFloat(0.74, 0.88, cp));
        const degradePulse = smoothstepFloat(0.58, 0.74, cp) * (1 - smoothstepFloat(0.84, 0.96, cp));

        if (blTurboRoot) {
          blTurboRoot.visible = true;

          // Attach animated 3D airflow streamlines into the Blender GLB wrapper
          // Align airflow local Z axis (intake +Z -> exhaust -Z) with GLB engine local Y axis (nose +Y -> exhaust -Y)
          if (airflowPts.parent !== blTurboRoot) {
            blTurboRoot.add(airflowPts);
            airflowPts.rotation.set(-Math.PI * 0.5, 0, 0);
          }

          // Anticipation spool-up: rotors visibly accelerate before axial cutaway opens
          const spoolFactor = 0.35 + smoothstepFloat(0.04, 0.32, cp) * 1.45;
          blTurboStages.forEach((st) => {
            if (st.spinSpeed !== 0) {
              st.node.rotation.y = t * st.spinSpeed * spoolFactor;
            }
            st.node.position.y = st.basePos.y + explodeCurve * st.explodeZ;
          });

          blCombustorMats.forEach((cm) => {
            cm.emissiveIntensity = 1.65 + degradePulse * 1.45 + Math.sin(t * 6.0) * 0.25;
          });

          const pAttr = airGeo.getAttribute("position") as THREE.BufferAttribute;
          const cAttr = airGeo.getAttribute("color") as THREE.BufferAttribute;
          for (let i = 0; i < airCount; i++) {
            const u = (airSeed[i] + t * 0.55) % 1;
            const z = lerp(2.5, -2.5, u);
            const radial = (0.28 + ((i % 7) / 7) * 0.58) * (z < -0.2 ? 0.72 : 1.0);
            const swirl = u * 8.0 + i * 1.3 + t * 2.4;
            pAttr.setXYZ(i, Math.cos(swirl) * radial, Math.sin(swirl) * radial, z);
            const heat = smoothstepFloat(0.42, 0.66, u);
            cAttr.setXYZ(i, lerp(0.55, 1.0, heat), lerp(0.85, 0.24, heat), lerp(1.0, 0.12, heat));
          }
          pAttr.needsUpdate = true;
          cAttr.needsUpdate = true;
          airflowPts.visible = cp > 0.32;

          // Smoothly rotate from frontal intake (matches LoanTrack->Turbofan v2 Frame 89) -> side-facing cutaway
          const turnToSide = smoothstepFloat(0.12, 0.38, cp);
          blTurboRoot.rotation.set(0, lerp(Math.PI * 0.5, 0, turnToSide), Math.PI * 0.5);

          // Larger hero scale assembled; pulls back smoothly at peak explosion so exhaust tip never clips
          const baseDist = (blTurboRadius / Math.sin(minFov / 2)) * 0.86;
          const closeIn = Math.sin(smoothstepFloat(0.16, 0.84, cp) * Math.PI) * 0.10;
          const angle = lerp(0.38, 1.08, cp) + Math.sin(t * 0.32) * 0.03;
          const dist = baseDist * (1.0 - closeIn + explodeCurve * 0.34);
          // Smoothly release from LoanTrack->Turbofan intake Frame 89 & lock into Turbofan->ReadLips Frame 0
          const bridgeExit = smoothstepFloat(0.12, 0.34, cp);
          const bridgeEntry = smoothstepFloat(0.68, 0.88, cp);
          const rawPosX = blTurboCenter.x + Math.sin(angle) * dist;
          const rawPosY = blTurboCenter.y + lerp(0.22, 0.12, cp) * dist;
          const rawPosZ = blTurboCenter.z + Math.cos(angle) * dist;
          const outPosX = lerp(0, rawPosX, bridgeExit);
          const outPosY = lerp(0.35, rawPosY, bridgeExit);
          const outPosZ = lerp(5.8, rawPosZ, bridgeExit);
          const outLookX = lerp(0, blTurboCenter.x, bridgeExit);
          const outLookY = lerp(0, blTurboCenter.y, bridgeExit);
          const outLookZ = lerp(0.5, blTurboCenter.z, bridgeExit);
          camGoalPos.set(
            lerp(outPosX, 0, bridgeEntry),
            lerp(outPosY, 0.35, bridgeEntry),
            lerp(outPosZ, 5.8, bridgeEntry)
          );
          camGoalLook.set(
            lerp(outLookX, 0, bridgeEntry),
            lerp(outLookY, 0, bridgeEntry),
            lerp(outLookZ, 0.5, bridgeEntry)
          );
        } else {
          engineGroup.visible = true;
          if (airflowPts.parent !== engineGroup) {
            engineGroup.add(airflowPts);
            airflowPts.rotation.set(0, 0, 0);
          }
          rotors[0].rotation.z = t * 1.4;
          for (let i = 1; i < rotors.length; i++) {
            rotors[i].rotation.z = t * (2.2 + i * 0.45);
          }
          const explode = 0.08 + explodeCurve * 0.78;
          noseGroup.position.z = explode * 1.55;
          fanGroup.position.z = 1.28 + explode * 1.05;
          hpt.position.z = -0.82 - explode * 0.75;
          lpt.position.z = -1.16 - explode * 1.2;
          tail.position.z = -1.62 - explode * 1.55;
          combustorMat.emissiveIntensity = 1.9 + degradePulse * 2.1 + Math.sin(t * 7.0) * 0.35;

          const pAttr = airGeo.getAttribute("position") as THREE.BufferAttribute;
          const cAttr = airGeo.getAttribute("color") as THREE.BufferAttribute;
          for (let i = 0; i < airCount; i++) {
            const u = (airSeed[i] + t * 0.55) % 1;
            const z = lerp(2.6, -2.7, u);
            const radial = (0.28 + ((i % 7) / 7) * 0.58) * (z < -0.2 ? 0.72 : 1.0);
            const swirl = u * 8.0 + i * 1.3 + t * 2.4;
            pAttr.setXYZ(i, Math.cos(swirl) * radial, Math.sin(swirl) * radial, z);
            const heat = smoothstepFloat(0.42, 0.66, u);
            cAttr.setXYZ(i, lerp(0.55, 1.0, heat), lerp(0.85, 0.24, heat), lerp(1.0, 0.12, heat));
          }
          pAttr.needsUpdate = true;
          cAttr.needsUpdate = true;
          airflowPts.visible = true;

          const baseDist = (engSphere.radius / Math.sin(minFov / 2)) * 0.78;
          const closeIn = Math.sin(smoothstepFloat(0.18, 0.84, cp) * Math.PI) * 0.22;
          const angle = lerp(0.55, 1.28, cp) + Math.sin(t * 0.35) * 0.04;
          const dist = baseDist * (1.0 - closeIn);
          camGoalPos.set(
            engCenter.x + Math.sin(angle) * dist,
            engCenter.y + lerp(0.24, 0.12, cp) * dist,
            engCenter.z + Math.cos(angle) * dist
          );
          camGoalLook.set(engCenter.x, engCenter.y, engCenter.z - cp * 0.12);
        }
      } else if (chapIdx === 4 && blReadLips) {
        // 05 · READLIPSPROJECT (Scroll-coupled speaking jaw + subtle nod + sweeping rim light carving lip ROI)
        blReadLips.root.visible = true;
        accentLight.position.set(lerp(-1.9, 2.1, smoothstepFloat(0.1, 0.85, lp)), -0.1, 1.35);
        const jaw = blReadLips.refs.HEAD_Jaw;
        const speakWave = Math.abs(Math.sin(lp * Math.PI * 6 + t * 1.8));
        if (jaw && blReadLips.basePos.HEAD_Jaw) {
          jaw.position.y = blReadLips.basePos.HEAD_Jaw.y - speakWave * 0.055;
        }
        // Synchronize sculpted lower lip & hairline tracking contour with speech articulation
        const lipDip = speakWave * 0.036;
        if (blReadLipsLowerLip) {
          blReadLipsLowerLip.position.y = blReadLipsLowerBaseY - lipDip;
        }
        blReadLipsLowerMarkers.forEach((m) => {
          m.obj.position.y = m.baseY - lipDip;
        });
        if (blReadLipsContour) {
          const posAttr = blReadLipsContour.geometry.getAttribute("position") as THREE.BufferAttribute;
          blReadLipsBasePts.forEach((bp, idx) => {
            posAttr.setXYZ(idx, bp.x, bp.isLow ? bp.y - lipDip : bp.y, bp.z);
          });
          posAttr.needsUpdate = true;
        }
        blReadLips.root.rotation.x = Math.sin(lp * Math.PI * 2) * 0.045;
        const zoom = smoothstepFloat(0.26, 0.76, lp);
        const baseDist = (blReadLips.radius / Math.sin(minFov / 2)) * 1.04;
        const dist = lerp(baseDist * 1.02, baseDist * 0.68, zoom);
        const angle = lerp(-0.48, 0.34, lp) + Math.sin(t * 0.4) * 0.04;
        const ty = lerp(blReadLips.center.y + 0.02, blReadLips.center.y - 0.24, zoom);
        // Smoothly release from exact Turbofan->ReadLips v1 bridge Frame 89 pose over lp ∈ [0.12, 0.34]
        const bridgeExit = smoothstepFloat(0.12, 0.34, lp);
        const rawPosX = blReadLips.center.x + Math.sin(angle) * dist;
        const rawPosY = ty + 0.08;
        const rawPosZ = blReadLips.center.z + Math.cos(angle) * dist;
        camGoalPos.set(
          lerp(0, rawPosX, bridgeExit),
          lerp(0.08, rawPosY, bridgeExit),
          lerp(4.45, rawPosZ, bridgeExit)
        );
        camGoalLook.set(
          lerp(0, blReadLips.center.x, bridgeExit),
          lerp(-0.08, ty, bridgeExit),
          lerp(0.15, blReadLips.center.z + 0.28, bridgeExit)
        );
      } else if (chapIdx === 5 && blFoodBiz) {
        // 06 · FOODBIZ AI (Preserves exact BASIC / STATE / CENTRAL glass panels + 1:1 entry/exit camera locks)
        blFoodBiz.root.visible = true;
        const decideShift = smoothstepFloat(0.28, 0.78, lp);
        accentLight.position.set(lerp(-1.1, 1.1, decideShift), 2.1, 0.85);
        accentLight.color.lerp(tmpAccCol.setHex(decideShift > 0.5 ? 0x38bdf8 : 0xff8c42), 0.12);
        // Subtle living hover on the high-res textured glass panels (pinned at exact seam heights at entry/exit)
        const hoverEnv = Math.sin(lp * Math.PI);
        blFoodPanels.forEach((fp, i) => {
          fp.mesh.position.y = fp.baseY + Math.sin(t * 1.8 + i * 1.1) * 0.03 * hoverEnv;
        });
        const baseDist = (blFoodBiz.radius / Math.sin(minFov / 2)) * 0.94;
        const angle = lerp(0.58, -0.32, lp);
        const dist = baseDist * lerp(0.98, 0.82, Math.sin(lp * Math.PI));
        const rawPosX = blFoodBiz.center.x + Math.sin(angle) * dist * 0.72;
        const rawPosY = blFoodBiz.center.y + lerp(0.64, 0.56, lp) * dist;
        const rawPosZ = blFoodBiz.center.z + Math.cos(angle) * dist * 0.76;
        const rawLookX = blFoodBiz.center.x;
        const rawLookY = blFoodBiz.center.y + 0.18;
        const rawLookZ = blFoodBiz.center.z - 0.15;
        // Seamless release from ReadLips->FoodBiz v2 Frame 89 (0.8, 4.0, 6.4) & lock into FoodBiz->OrganBridge v2 Frame 0 (2.2, 4.4, 6.8)
        const bridgeExit = smoothstepFloat(0.12, 0.36, lp);
        const bridgeEntry = smoothstepFloat(0.64, 0.88, lp);
        const outPosX = lerp(0.8, rawPosX, bridgeExit);
        const outPosY = lerp(4.0, rawPosY, bridgeExit);
        const outPosZ = lerp(6.4, rawPosZ, bridgeExit);
        const outLookX = lerp(0, rawLookX, bridgeExit);
        const outLookY = lerp(1.8, rawLookY, bridgeExit);
        const outLookZ = lerp(0.1, rawLookZ, bridgeExit);
        camGoalPos.set(
          lerp(outPosX, 2.2, bridgeEntry),
          lerp(outPosY, 4.4, bridgeEntry),
          lerp(outPosZ, 6.8, bridgeEntry)
        );
        camGoalLook.set(
          lerp(outLookX, 0, bridgeEntry),
          lerp(outLookY, 1.4, bridgeEntry),
          lerp(outLookZ, 0, bridgeEntry)
        );
      } else if (chapIdx === 6 && blOrganBridge) {
        // 07 · ORGANBRIDGE (Low-angle ambulance tracking shot continuing EXACTLY from FoodBiz->OrganBridge v2 Frame 89)
        blOrganBridge.root.visible = true;
        const amb = blOrganHeroAmb || blOrganBridge.refs.AMBULANCE_Unit;
        const baseDist = (blOrganBridge.radius / Math.sin(minFov / 2)) * 0.90;
        const bridgeExit = smoothstepFloat(0.12, 0.42, lp);
        if (amb) {
          const u = clamp01(0.62 + lp * 0.30);
          const pt = organRouteCurve.getPointAt(u);
          const tan = organRouteCurve.getTangentAt(u);
          amb.position.copy(pt);
          amb.rotation.y = Math.atan2(-tan.z, tan.x);
          accentLight.position.set(pt.x, pt.y + 0.78, pt.z);
          // Match exact Blender Frame 89 low-angle hero tracking camera at seam, then gently lift for city view
          const pt89 = organRouteCurve.getPointAt(0.62);
          const tan89 = organRouteCurve.getTangentAt(0.62);
          const entryPosX = pt89.x - tan89.x * 2.15;
          const entryPosY = pt89.y + 1.05;
          const entryPosZ = pt89.z - tan89.z * 2.15 + 0.95;
          const entryLookX = pt89.x + 0.35;
          const entryLookY = pt89.y + 0.18;
          const entryLookZ = pt89.z - 0.1;

          const liftOut = smoothstepFloat(0.28, 0.85, lp);
          const rawPosX = lerp(pt.x - tan.x * 2.2, blOrganBridge.center.x - baseDist * 0.35, liftOut);
          const rawPosY = lerp(pt.y + 1.15, blOrganBridge.center.y + baseDist * 0.48, liftOut);
          const rawPosZ = lerp(pt.z - tan.z * 2.2 + 0.95, blOrganBridge.center.z + baseDist * 0.65, liftOut);
          const rawLookX = lerp(pt.x + 0.25, blOrganBridge.center.x, liftOut);
          const rawLookY = lerp(pt.y + 0.18, blOrganBridge.center.y + 0.22, liftOut);
          const rawLookZ = lerp(pt.z, blOrganBridge.center.z, liftOut);
          camGoalPos.set(
            lerp(entryPosX, rawPosX, bridgeExit),
            lerp(entryPosY, rawPosY, bridgeExit),
            lerp(entryPosZ, rawPosZ, bridgeExit)
          );
          camGoalLook.set(
            lerp(entryLookX, rawLookX, bridgeExit),
            lerp(entryLookY, rawLookY, bridgeExit),
            lerp(entryLookZ, rawLookZ, bridgeExit)
          );
        } else {
          accentLight.position.set(0.0, 1.5, 0.0);
          const angle = lerp(-0.56, 0.56, lp);
          const dist = baseDist * lerp(0.98, 0.80, Math.sin(lp * Math.PI));
          camGoalPos.set(
            blOrganBridge.center.x + Math.sin(angle) * dist * 0.76,
            blOrganBridge.center.y + lerp(0.58, 0.44, lp) * dist,
            blOrganBridge.center.z + Math.cos(angle) * dist * 0.76
          );
          camGoalLook.set(blOrganBridge.center.x, blOrganBridge.center.y + 0.22, blOrganBridge.center.z);
        }
      }

      // Smooth damped camera glide + subtle lens FOV breathing + matched seam camera momentum
      if (!camInitialized) {
        camera.position.copy(camGoalPos);
        camCurrLook.copy(camGoalLook);
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        camInitialized = true;
      } else {
        // Apply unique per-seam directional push/axis matching so consecutive chapters feel physically continuous
        // (Disabled during calibrated Blender bridges so entry/exit handoffs remain locked 1:1 with zero lateral slide)
        if (!inAnyBridge) {
          if (seamOut > 0.005 && chapIdx < 6) {
            if (chapIdx === 0) camGoalPos.y -= seamOut * 1.4; // QueueFree dives down into desk plane
            if (chapIdx === 1) camGoalPos.x += seamOut * 1.6; // ParityX wipes right into LoanTrack flatbed
            if (chapIdx === 2) { camGoalPos.y -= seamOut * 0.9; camGoalPos.z -= seamOut * 1.1; } // LoanTrack drops low into Turbine intake
            if (chapIdx === 3) camGoalPos.z -= seamOut * 1.8; // Turbofan pushes through circular exhaust -> ReadLips
            if (chapIdx === 4) camGoalPos.y += seamOut * 1.4; // ReadLips lifts upward into FoodBiz kitchen
            if (chapIdx === 5) camGoalPos.y += seamOut * 2.1; // FoodBiz climbs aerial into OrganBridge city
          }
          if (seamIn > 0.005 && chapIdx > 0) {
            if (chapIdx === 1) camGoalPos.y += seamIn * 1.2; // ParityX rises from desk plane
            if (chapIdx === 2) camGoalPos.x -= seamIn * 1.5; // LoanTrack enters from left matching ParityX momentum
            if (chapIdx === 3) camGoalPos.z += seamIn * 1.4; // Turbofan reveals back from macro intake
            if (chapIdx === 4) camGoalPos.z += seamIn * 1.3; // ReadLips pulls back from circular axis
            if (chapIdx === 5) camGoalPos.y -= seamIn * 1.1; // FoodBiz settles from above
            if (chapIdx === 6) camGoalPos.y += seamIn * 1.8; // OrganBridge descends from aerial overview
          }
        }
        camera.position.lerp(camGoalPos, 0.12);
        camCurrLook.lerp(camGoalLook, 0.13);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = lerp(camera.fov, targetFov, 0.09);
          camera.updateProjectionMatrix();
        }
      }
      camera.lookAt(camCurrLook);

      renderer.render(scene, camera);
      const workMs = performance.now() - workStartMs;
      qualityController.sampleWorkDuration(workMs, nowMs, frameIntervalMs, minIntervalMs > 0);
      recordRenderedFrame(workMs, nowMs);
    };

    // Synchronous pre-warm render for both scenes so zero shader compilation stalls happen mid-scroll
    engineGroup.visible = true;
    hospitalGroup.visible = false;
    renderer.render(scene, camera);
    engineGroup.visible = false;
    hospitalGroup.visible = true;
    renderer.render(scene, camera);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      unsubQuality();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  // 2. SINGLE PERSISTENT CANVAS 2D ENGINE (Projects 2,3,5,6,7 + Physical Match-Cut Morph Bridges)
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvas2dRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = host.clientWidth || 720;
    let h = host.clientHeight || 540;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      w = host.clientWidth || 720;
      h = host.clientHeight || 540;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(() => requestAnimationFrame(syncSize));
    ro.observe(host);

    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      if (!stateRef.current.active) return;

      const sp = stateRef.current.stageProgress;
      const idxF = sp * 7; // 0..7 across all 7 Blender 3D scenes

      // Keep 2D overlay completely transparent over QueueFree, ParityX, LoanTrack, FoodBiz & OrganBridge
      const isTurbofanHud = idxF > 3.05 && idxF < 3.95;
      const isReadLipsHud = idxF > 4.08 && idxF < 4.92;
      if (!isTurbofanHud && !isReadLipsHud) {
        ctx.clearRect(0, 0, w, h);
        return;
      }

      const t = (now - start) / 1000;
      if (isReadLipsHud) {
        ctx.clearRect(0, 0, w, h);
        // Right-aligned vertical pipeline badge stack clear of BOTH bust forehead AND bottom-left title
        const stages = ["FRAMES T-2..T0", "LIP ROI CROP", "3D CNN + BiLSTM + CTC", "DECODED SEQ"];
        const activeIdx = Math.floor(t * 1.1) % stages.length;
        const boxW = Math.min(184, w * 0.22);
        const startX = w - boxW - 28;
        const baseY = h * 0.34;
        stages.forEach((st, idx) => {
          const by = baseY + idx * 42;
          const hot = idx === activeIdx;
          ctx.fillStyle = hot ? "rgba(255,59,29,0.24)" : "rgba(5,5,7,0.78)";
          ctx.strokeStyle = hot ? "#ff3b1d" : "rgba(255,255,255,0.20)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(startX, by, boxW, 32, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = hot ? "#ffffff" : "#a1a1aa";
          ctx.font = "600 8px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText(st, startX + boxW * 0.5, by + 19);
          ctx.textAlign = "left";
        });
        return;
      }

      if (isTurbofanHud) {
        ctx.clearRect(0, 0, w, h);
        const cp = clamp01(idxF - 3);
        const isNarrow = w < 460;
        const bw = isNarrow ? Math.floor((w - 24) / 3.15) : 112;
        const callouts = [
          { x: isNarrow ? w * 0.18 : w * 0.22, y: h * 0.24, tx: w * 0.34, ty: h * 0.42, label: "FAN · N1 SPOOL", val: "INTAKE FLOW" },
          { x: w * 0.50, y: isNarrow ? h * 0.15 : h * 0.16, tx: w * 0.50, ty: h * 0.36, label: isNarrow ? "CORE · EGT" : "COMBUSTOR · EGT", val: "THERMAL" },
          { x: isNarrow ? w * 0.82 : w * 0.78, y: h * 0.24, tx: w * 0.66, ty: h * 0.44, label: isNarrow ? "LPT · P50" : "LPT · P50 RATIO", val: "EXHAUST" },
        ];
        callouts.forEach((c) => {
          ctx.strokeStyle = "rgba(255, 59, 29, 0.75)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y + 12);
          ctx.lineTo(c.tx, c.ty);
          ctx.stroke();
          ctx.fillStyle = "#ff3b1d";
          ctx.beginPath();
          ctx.arc(c.tx, c.ty, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(5, 5, 7, 0.86)";
          ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
          ctx.beginPath();
          ctx.roundRect(c.x - bw * 0.5, c.y - 16, bw, 28, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = `600 ${isNarrow ? 7 : 8}px ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.fillText(c.label, c.x, c.y - 3);
          ctx.fillStyle = "#ff7b66";
          ctx.fillText(c.val, c.x, c.y + 7);
          ctx.textAlign = "left";
        });

        // NASA C-MAPSS Degradation & RUL Prediction Curve (bottom-right, cleanly clear of bottom-left title & bottom-right buttons)
        const gw = w < 900 ? w - 40 : Math.min(340, w * 0.28);
        const gx = w < 900 ? 20 : w - gw - 28;
        const gy = w < 900 ? h - 138 : h - 148;
        const gh = 54;
        ctx.fillStyle = "rgba(5, 5, 7, 0.84)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.beginPath();
        ctx.roundRect(gx, gy, gw, gh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "600 8px ui-monospace, monospace";
        ctx.fillText("NASA C-MAPSS DEGRADATION & RUL · ILLUSTRATIVE", gx + 10, gy + 14);
        ctx.strokeStyle = "#ff3b1d";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          const px = gx + 10 + u * (gw - 20);
          const py = gy + 24 + Math.pow(u, 1.85) * 20;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        const markerU = clamp01(0.45 + cp * 0.45);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(gx + 10 + markerU * (gw - 20), gy + 24 + Math.pow(markerU, 1.85) * 20, 3.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      drawGridBackdrop(ctx, w, h);

      // Physical Morph Bridges & Domain Canvases
      if (idxF >= 0.85 && idxF < 1.18) {
        // MORPH: QueueFree Token -> ParityX Bilingual Document Planes
        const m = clamp01((idxF - 0.85) / 0.33);
        const docW = lerp(24, Math.min(220, w * 0.34), m);
        const docH = lerp(24, Math.min(320, h * 0.64), m);
        const sep = lerp(0, Math.min(130, w * 0.19), m);
        [w * 0.5 - sep - docW * 0.5, w * 0.5 + sep - docW * 0.5].forEach((x, idx) => {
          ctx.fillStyle = "rgba(12, 13, 18, 0.94)";
          ctx.strokeStyle = idx === 1 ? "#ff3b1d" : "rgba(255,255,255,0.22)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(x, (h - docH) * 0.5, docW, docH, lerp(12, 8, m));
          ctx.fill();
          ctx.stroke();
        });
      } else if (idxF >= 1.18 && idxF < 1.92) {
        // 02 · PARITYX
        const docW = Math.min(220, w * 0.36);
        const docH = Math.min(320, h * 0.64);
        const leftX = w * 0.5 - docW - Math.max(24, w * 0.05);
        const rightX = w * 0.5 + Math.max(24, w * 0.05);
        const topY = (h - docH) * 0.5;
        const drawDoc = (x: number, title: string, accent: string) => {
          ctx.fillStyle = "rgba(12, 13, 18, 0.94)";
          ctx.strokeStyle = "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.roundRect(x, topY, docW, docH, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = accent;
          ctx.font = "600 10px ui-monospace, monospace";
          ctx.fillText(title, x + 12, topY + 22);
        };
        drawDoc(leftX, "SOURCE · EN PAPER", "#e4e8ee");
        drawDoc(rightX, "TARGET · TA / HI", "#ff3b1d");
        for (let i = 0; i < 6; i++) {
          const y = topY + 48 + i * ((docH - 66) / 6);
          const isDrift = i === 2;
          ctx.fillStyle = isDrift ? "rgba(255,59,29,0.22)" : "rgba(255,255,255,0.08)";
          ctx.fillRect(leftX + 12, y, docW - 24, 24);
          ctx.fillRect(rightX + 12, y, docW - 24, 24);
          ctx.fillStyle = isDrift ? "#ff7b66" : "#d4d4d8";
          ctx.font = "500 9px ui-monospace, monospace";
          ctx.fillText(isDrift ? "∀x: f(x) ≥ 0" : `SEG 0${i + 1}`, leftX + 18, y + 15);
          ctx.fillText(isDrift ? "∀x: f(x) > 0 [!]" : "ALIGNED", rightX + 18, y + 15);
          const x1 = leftX + docW;
          const x2 = rightX;
          ctx.strokeStyle = isDrift ? "#ff3b1d" : "rgba(52,211,153,0.55)";
          ctx.lineWidth = isDrift ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(x1, y + 12);
          ctx.bezierCurveTo((x1 + x2) * 0.5, y, (x1 + x2) * 0.5, y + 24, x2, y + 12);
          ctx.stroke();
        }
      } else if (idxF >= 1.92 && idxF < 2.22) {
        // MORPH: ParityX Document Planes -> LoanTrack 4 Exploded OCR Layers
        const m = clamp01((idxF - 1.92) / 0.3);
        const cardW = Math.min(320, w * 0.64);
        const cardH = lerp(140, 58, m);
        for (let i = 0; i < 4; i++) {
          const y = lerp(h * 0.5 - 70, h * 0.16 + i * 82, m);
          ctx.fillStyle = "rgba(12, 13, 18, 0.94)";
          ctx.strokeStyle = i === 2 ? "#ff3b1d" : "rgba(255,255,255,0.2)";
          ctx.beginPath();
          ctx.roundRect((w - cardW) * 0.5, y, cardW, cardH, 7);
          ctx.fill();
          ctx.stroke();
        }
      } else if (idxF >= 2.22 && idxF < 2.88) {
        // Distinct dark atmospheric slate-indigo backdrop for LoanTrack (not the same red grid)
        const loanGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        loanGrad.addColorStop(0, "rgba(56, 189, 248, 0.09)");
        loanGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.42)");
        loanGrad.addColorStop(1, "#050507");
        ctx.fillStyle = loanGrad;
        ctx.fillRect(0, 0, w, h);

        // Monumental Spatial Isometric Invoice Disassembly (occupies ~68% of viewport)
        const lp = clamp01((idxF - 2.22) / 0.66);
        const layers = [
          {
            title: "01 · DISBURSEMENT INVOICE CAPTURE",
            fields: ["INV #LT-4821", "VENDOR: KAVERI AGRO EQUIP.", "AMT: ₹4,85,000"],
            accent: "#94a3b8",
          },
          {
            title: "02 · OCR REGION & FIELD EXTRACTION",
            fields: ["GSTIN: 33AABCU9603R1ZM", "ITEM: ROTAVATOR 6FT", "DATE: VERIFIED"],
            accent: "#e2e8f0",
          },
          {
            title: "03 · SANCTIONED PURPOSE MATCHING",
            fields: ["SANCTION: FARM MACHINERY", "MATCH: ALIGNED", "DRIFT: NONE"],
            accent: "#ff3b1d",
          },
          {
            title: "04 · DUPLICATE HASH & RISK AUDIT",
            fields: ["SHA256: UNIQUE", "PRIOR CLAIMS: 0", "STATUS: AUDIT READY"],
            accent: "#34d399",
          },
        ];

        const panelW = Math.min(w * 0.68, 780);
        const panelH = Math.min(h * 0.145, 108);
        const stackSpan = Math.min(h * 0.62, 470);
        const activeLayer = Math.floor(t * 0.85) % layers.length;

        layers.forEach((layer, idx) => {
          const spread = lerp(0.35, 1.0, smoothstepFloat(0.0, 0.45, lp));
          const xOffset = (idx - 1.5) * (w < 640 ? 8 : 34) * spread;
          const x = (w - panelW) * 0.5 + xOffset;
          const y = (h - stackSpan) * 0.48 + (idx / 3) * (stackSpan - panelH);
          const isAct = idx === activeLayer;

          // Vertical data extraction conduits
          if (idx < layers.length - 1) {
            ctx.strokeStyle = isAct ? "rgba(255, 59, 29, 0.85)" : "rgba(255, 255, 255, 0.14)";
            ctx.lineWidth = isAct ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(w * 0.5, y + panelH);
            ctx.lineTo(w * 0.5, y + panelH + 30);
            ctx.stroke();
          }

          ctx.fillStyle = isAct ? "rgba(18, 20, 28, 0.96)" : "rgba(9, 10, 15, 0.92)";
          ctx.strokeStyle = isAct ? layer.accent : "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = isAct ? 2 : 1;
          ctx.beginPath();
          ctx.roundRect(x, y, panelW, panelH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = layer.accent;
          ctx.font = `700 ${w < 640 ? 10 : 12}px ui-monospace, monospace`;
          ctx.fillText(layer.title, x + 20, y + 28);

          // Structured OCR field pills inside each layer
          const pillW = (panelW - 56) / 3;
          layer.fields.forEach((f, fi) => {
            const px = x + 20 + fi * (pillW + 8);
            const py = y + 44;
            ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
            ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
            ctx.beginPath();
            ctx.roundRect(px, py, pillW, panelH - 58, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#e4e4e7";
            ctx.font = `500 ${w < 640 ? 8 : 10}px ui-monospace, monospace`;
            ctx.fillText(f, px + 10, py + (panelH - 58) * 0.58);
          });

          if (isAct) {
            const scanX = x + 14 + ((t * 0.95) % 1) * (panelW - 28);
            ctx.strokeStyle = "rgba(255, 59, 29, 0.85)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(scanX, y + 6);
            ctx.lineTo(scanX, y + panelH - 6);
            ctx.stroke();
          }
        });
      } else if (idxF >= 2.88 && idxF <= 3.15) {
        // MORPH: LoanTrack Layers -> Concentric Turbine Rings
        const m = clamp01((idxF - 2.88) / 0.27);
        for (let i = 0; i < 4; i++) {
          const r = lerp(140 - i * 24, 42 + i * 26, m);
          ctx.strokeStyle = i === 1 ? "#ff3b1d" : "rgba(226,232,240,0.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(w * 0.5, h * 0.5, lerp(160, r, m), lerp(28, r, m), t * (i + 1) * 0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (idxF >= 3.85 && idxF < 4.18) {
        // MORPH: Turbofan Rotor -> ReadLips 20-Point Facial Lip Ring
        const m = clamp01((idxF - 3.85) / 0.33);
        const rx = lerp(120, Math.min(124, w * 0.23), m);
        const ry = lerp(120, rx * 0.44, m);
        ctx.strokeStyle = "#ff3b1d";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          const px = w * 0.5 + Math.cos(a) * rx;
          const py = h * 0.46 + Math.sin(a) * ry;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (idxF >= 4.18 && idxF < 4.88) {
        // 05 · READLIPSPROJECT — Full Facial & Lip Landmark Mesh + Frame-to-Decoded-Word Workflow
        const cx = w * 0.5;
        const cy = h * 0.36;
        const faceRx = Math.min(108, w * 0.21);
        const faceRy = faceRx * 1.16;

        // Jawline & brow landmark contour
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = Math.PI * 0.12 + (i / 16) * Math.PI * 0.76;
          const px = cx + Math.cos(a) * faceRx;
          const py = cy + Math.sin(a) * faceRy * 0.85;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        }
        ctx.stroke();

        // Eye & nose bridge landmarks
        [-1, 1].forEach((side) => {
          const ex = cx + side * faceRx * 0.36;
          const ey = cy - faceRy * 0.18;
          ctx.strokeStyle = "rgba(226, 232, 240, 0.35)";
          ctx.beginPath();
          ctx.ellipse(ex, ey, 16, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Mouth ROI & active 20-point outer/inner lip landmarks
        const mx = cx;
        const my = cy + faceRy * 0.34;
        const rx = faceRx * 0.44;
        const ry = rx * 0.42 + Math.sin(t * 4.2) * 8;
        ctx.strokeStyle = "rgba(255,59,29,0.85)";
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(mx - rx - 14, my - 30, (rx + 14) * 2, 60);
        ctx.setLineDash([]);
        ctx.fillStyle = "#ff3b1d";
        ctx.font = "600 9px ui-monospace, monospace";
        ctx.fillText("MOUTH ROI · 68-PT LANDMARK MESH", mx - rx - 14, my - 36);

        for (let ring = 0; ring < 2; ring++) {
          const s = ring === 0 ? 1 : 0.62;
          ctx.strokeStyle = ring === 0 ? "#e2e8f0" : "#ff3b1d";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let i = 0; i <= 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const px = mx + Math.cos(a) * rx * s;
            const py = my + Math.sin(a) * ry * s;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Frame Sequence -> 3D CNN + BiLSTM + CTC -> Decoded Output Strip
        const stages = ["FRAMES T-2..T0", "LIP ROI CROP", "3D CNN + BiLSTM + CTC", "DECODED SEQ"];
        const activeIdx = Math.floor(t * 1.1) % stages.length;
        const boxW = Math.min(110, (w - 48) / 4 - 6);
        const startX = (w - (boxW * 4 + 18)) * 0.5;
        const stripY = h - 76;
        stages.forEach((st, idx) => {
          const bx = startX + idx * (boxW + 6);
          const hot = idx === activeIdx;
          ctx.fillStyle = hot ? "rgba(255,59,29,0.18)" : "rgba(12,13,18,0.9)";
          ctx.strokeStyle = hot ? "#ff3b1d" : "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.roundRect(bx, stripY, boxW, 38, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = hot ? "#ffffff" : "#a1a1aa";
          ctx.font = "600 8px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText(st, bx + boxW * 0.5, stripY + 23);
          ctx.textAlign = "left";
        });
      } else if (idxF >= 4.88 && idxF < 5.18) {
        // MORPH: Lip Landmarks -> FoodBiz Decision Tree Nodes
        const m = clamp01((idxF - 4.88) / 0.3);
        const targets = [
          { x: 0.5, y: 0.16 },
          { x: 0.26, y: 0.44 },
          { x: 0.74, y: 0.44 },
          { x: 0.18, y: 0.76 },
          { x: 0.5, y: 0.76 },
          { x: 0.82, y: 0.76 },
        ];
        targets.forEach((tg, i) => {
          const a = (i / targets.length) * Math.PI * 2;
          const x = lerp(w * 0.5 + Math.cos(a) * 110, tg.x * w, m);
          const y = lerp(h * 0.4 + Math.sin(a) * 45, tg.y * h, m);
          ctx.fillStyle = "#ff3b1d";
          ctx.beginPath();
          ctx.arc(x, y, lerp(4, 16, m), 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (idxF >= 5.18 && idxF < 5.88) {
        // 06 · FOODBIZ AI
        const nodes = [
          { x: 0.5, y: 0.16, label: "FOOD BUSINESS INTAKE", tier: "INPUT" },
          { x: 0.26, y: 0.44, label: "PETTY / < ₹12L", tier: "TIER A" },
          { x: 0.74, y: 0.44, label: "SCALE / > ₹12L", tier: "TIER B" },
          { x: 0.18, y: 0.76, label: "BASIC REG.", tier: "CHECKLIST" },
          { x: 0.5, y: 0.76, label: "STATE FSSAI", tier: "CHECKLIST" },
          { x: 0.82, y: 0.76, label: "CENTRAL FSSAI", tier: "CHECKLIST" },
        ];
        const edges: [number, number][] = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5]];
        const activePath = Math.floor(t * 0.7) % 3;
        const hotEdges = activePath === 0 ? [0, 2] : activePath === 1 ? [0, 3] : [1, 5];
        edges.forEach(([a, b], idx) => {
          ctx.strokeStyle = hotEdges.includes(idx) ? "#ff3b1d" : "rgba(255,255,255,0.18)";
          ctx.lineWidth = hotEdges.includes(idx) ? 2.2 : 1;
          ctx.beginPath();
          ctx.moveTo(nodes[a].x * w, nodes[a].y * h);
          ctx.lineTo(nodes[b].x * w, nodes[b].y * h);
          ctx.stroke();
        });
        nodes.forEach((n) => {
          const nw = Math.min(132, w * 0.24);
          ctx.fillStyle = "rgba(12,13,18,0.95)";
          ctx.strokeStyle = "rgba(255,255,255,0.2)";
          ctx.beginPath();
          ctx.roundRect(n.x * w - nw * 0.5, n.y * h - 22, nw, 44, 6);
          ctx.fill();
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#ff3b1d";
          ctx.font = "600 8px ui-monospace, monospace";
          ctx.fillText(n.tier, n.x * w, n.y * h - 5);
          ctx.fillStyle = "#f4f4f5";
          ctx.font = "600 9px ui-monospace, monospace";
          ctx.fillText(n.label, n.x * w, n.y * h + 11);
          ctx.textAlign = "left";
        });
      } else {
        // 07 · ORGANBRIDGE (with smooth branch -> corridor entry at 5.88..6.15)
        const m = clamp01((idxF - 5.88) / 0.27);
        const pad = Math.max(44, w * 0.12);
        const p0 = { x: pad, y: h * 0.68 };
        const p1 = { x: w * 0.42, y: h * 0.26 };
        const p2 = { x: w * 0.68, y: h * 0.58 };
        const p3 = { x: w - pad, y: h * 0.3 };
        ctx.strokeStyle = "#ff3b1d";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, lerp(p0.x, p3.x, m), lerp(p0.y, p3.y, m));
        ctx.stroke();

        const bezier = (u: number) => {
          const k = 1 - u;
          return {
            x: k * k * k * p0.x + 3 * k * k * u * p1.x + 3 * k * u * u * p2.x + u * u * u * p3.x,
            y: k * k * k * p0.y + 3 * k * k * u * p1.y + 3 * k * u * u * p2.y + u * u * u * p3.y,
          };
        };
        if (m > 0.7) {
          [
            { u: 0.0, label: "DONOR HOSPITAL", color: "#34d399" },
            { u: 0.48, label: "TRANSIT HANDOFF", color: "#fbbf24" },
            { u: 1.0, label: "RECIPIENT OR", color: "#34d399" },
          ].forEach((cp) => {
            const pt = bezier(cp.u);
            ctx.fillStyle = "#050507";
            ctx.strokeStyle = cp.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#e4e8ee";
            ctx.font = "600 9px ui-monospace, monospace";
            ctx.fillText(cp.label, pt.x - 34, pt.y - 14);
          });
          const unit = bezier((t * 0.24) % 1);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(unit.x, unit.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const idxF = stageProgress * 7;
  const showWebGL = true;
  const show2DOverlay = (idxF > 3.05 && idxF < 3.95) || (idxF > 4.08 && idxF < 4.92);

  return (
    <div
      ref={hostRef}
      className="relative h-full w-full overflow-hidden bg-[#050507]"
    >
      {/* Persistent Single-Context WebGL Layer (QueueFree + TurbofanGuard) */}
      <div
        ref={webglHostRef}
        className="absolute inset-0 h-full w-full"
        style={{ opacity: showWebGL ? 1 : 0, pointerEvents: showWebGL ? "auto" : "none" }}
      />

      {/* Persistent Canvas 2D Layer (Projects 2,3,5,6,7 + Morph Bridges + Turbofan Sensor/RUL HUD) */}
      <canvas
        ref={canvas2dRef}
        className="pointer-events-none absolute inset-0 block h-full w-full"
        style={{ opacity: show2DOverlay ? 1 : 0 }}
      />
    </div>
  );
}
