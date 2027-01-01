"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GPU_BUDGETS, type GpuBudget } from "@/lib/performanceProfile";
import { AdaptiveQualityController } from "@/lib/adaptiveQuality";
import { recordRenderedFrame } from "@/lib/perfMetrics";

export interface AnimaticState {
  /** 0.0 -> 1.0 global timeline progress across all 6 Acts */
  progress: number;
  /** 0.0 -> 1.0 Hero portrait-to-particle SDF reveal */
  heroReveal: number;
  /** Optional 0.0 -> 1.0 Neural Manifold -> 3D Hospital OPD morph */
  hospitalMix?: number;
  /** Optional 0.0 -> 1.0 Stage opacity fade during solid 3D handoff */
  particleFade?: number;
  /** Pointer NDC for subtle interactive parallax */
  mouseX: number;
  mouseY: number;
}

export interface PerfMetrics {
  fps: number;
  frameMs: number;
  drawCalls: number;
  particles: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aNeural;
  attribute vec3 aHospital;
  attribute vec3 aHorizon;
  attribute float aLum;
  attribute float aRand;

  uniform float uTime;
  uniform float uHeroReveal;
  uniform float uDissolve;
  uniform float uNeuralMix;
  uniform float uHospitalMix;
  uniform float uHorizonMix;
  uniform float uTurbulence;
  uniform float uStageDim;
  uniform vec2 uMouse;
  uniform float uPixelRatio;
  uniform float uPointScale;

  varying float vLum;
  varying float vAlpha;
  varying float vVermilion;

  vec3 curlOffset(float r, float t, vec3 p) {
    float a = r * 6.2831853 * 5.0 + t * 0.8;
    return vec3(
      sin(p.y * 3.1 + a) * 0.48,
      cos(p.x * 2.7 - a * 0.9) * 0.42,
      sin(p.z * 3.4 + a * 0.7) * 0.55
    );
  }

  void main() {
    float r = aRand;

    // Stage 1: Portrait assembly (uHeroReveal 0 -> 1)
    float assembleT = clamp(uHeroReveal / 0.65, 0.0, 1.0);
    float localAsm = smoothstep(r * 0.25, 1.0, assembleT * 1.25);
    float invAsm = 1.0 - localAsm;
    vec3 portraitPos = position + curlOffset(r, uTime, position) * (invAsm * 1.45);

    // Stage 2: Morph Portrait -> 3D Spatial Neural Network (aNeural)
    vec3 morphed = mix(portraitPos, aNeural, uNeuralMix);

    // Stage 2b: Morph Neural Network -> 3D Hospital OPD Architecture (aHospital)
    morphed = mix(morphed, aHospital, uHospitalMix);

    // Stage 3: Morph -> Orbital Horizon Ring (aHorizon)
    morphed = mix(morphed, aHorizon, uHorizonMix);

    // Apply curl-noise river turbulence during transitions
    morphed += curlOffset(r, uTime, morphed) * uTurbulence;

    // Subtle living drift
    morphed.x += cos(uTime * 0.7 + r * 6.283) * 0.006 * localAsm;
    morphed.y += sin(uTime * 0.9 + r * 6.283) * 0.006 * localAsm;

    // Cursor repulsion ONLY once portrait begins dissolving into Neural/Project worlds (never over settled eyes/glasses)
    vec2 toMouse = morphed.xy - uMouse;
    float dist = length(toMouse);
    float activeRepel = clamp(uDissolve * 4.0 + uNeuralMix * 2.0, 0.0, 1.0) * (1.0 - uHorizonMix);
    float influence = smoothstep(0.45, 0.0, dist) * activeRepel * localAsm;
    vec2 push = dist > 0.0001 ? toMouse / dist : vec2(0.0, 1.0);
    morphed.xy += push * influence * 0.12;
    morphed.z += influence * 0.18;

    vec4 mvPos = modelViewMatrix * vec4(morphed, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float baseSize = mix(1.25, 3.1, pow(aLum, 1.15)) * (1.0 + uNeuralMix * 0.45);
    float depthFactor = 2.8 / max(-mvPos.z, 0.9);
    gl_PointSize = clamp(baseSize * uPointScale * uPixelRatio * depthFactor * (1.0 + uTurbulence * 0.65), 1.2, 9.2);

    // Particles fade out while settled hero is static, then re-ignite immediately as portrait dissolves
    float settleHide = smoothstep(0.45, 0.78, uHeroReveal) * (1.0 - clamp(uDissolve * 4.0 + uNeuralMix * 4.0, 0.0, 1.0));
    // Signal propagation wave sweeping across neural hubs
    float signalPulse = pow(0.5 + 0.5 * sin(uTime * 3.4 - morphed.x * 4.2 + r * 6.283), 4.0) * uNeuralMix * (1.0 - uHospitalMix);
    // Strict screen-space bottom-12% clamp in Finale so zero particles ever cross contact heading or buttons
    float ndcY = gl_Position.y / max(gl_Position.w, 0.001);
    float horizonSafe = 1.0 - smoothstep(-0.76, -0.64, ndcY) * smoothstep(0.05, 0.25, uHorizonMix);
    // Suppress dense particle clutter during structured 3D Neural Architecture & Finale Monolith so geometry reads cleanly
    float neuralCalm = 1.0 - smoothstep(0.05, 0.25, uNeuralMix) * 0.78;
    vLum = aLum;
    vVermilion = clamp(step(0.84, r) * max(uNeuralMix, uHorizonMix * 0.5) + signalPulse * 0.85, 0.0, 1.0);
    vAlpha = mix(0.32, 1.0, aLum) * smoothstep(0.0, 0.16, localAsm) * (1.0 - settleHide) * neuralCalm * (1.0 - uStageDim * 0.84) * (1.0 - uHorizonMix * 0.86) * horizonSafe;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vLum;
  varying float vAlpha;
  varying float vVermilion;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float circle = 1.0 - smoothstep(0.22, 0.5, d);

    vec3 silver = mix(vec3(0.76, 0.81, 0.90), vec3(1.0), smoothstep(0.25, 0.92, vLum));
    vec3 vermilion = vec3(1.0, 0.23, 0.11);
    vec3 col = mix(silver, vermilion, vVermilion);
    gl_FragColor = vec4(col, circle * vAlpha);
  }
`;

const CUTOUT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CUTOUT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReveal;
  uniform float uDissolveOut;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    if (uReveal <= 0.005) discard;
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.02) discard;

    // Pure smooth radial studio reveal starting strictly from 0 (zero premature collar/face bleed)
    float radial = length(vUv - vec2(0.5, 0.44)) * 1.05;
    float inMask = smoothstep(radial - 0.14, radial + 0.14, uReveal * 1.42 - 0.16);
    float outMask = 1.0 - smoothstep(0.0, 0.45, uDissolveOut * 1.15 - (1.0 - radial) * 0.35);

    float alpha = tex.a * inMask * outMask;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(tex.rgb, alpha);
  }
`;

export function AnimaticWorldCanvas({
  stateRef,
  onMetrics,
  gpuBudget = GPU_BUDGETS.high,
}: {
  stateRef: React.MutableRefObject<AnimaticState>;
  onMetrics?: (m: PerfMetrics) => void;
  gpuBudget?: GpuBudget;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onMetricsRef = useRef(onMetrics);
  onMetricsRef.current = onMetrics;
  const gpuRef = useRef<GpuBudget>(gpuBudget);
  const lastPropTierRef = useRef(gpuBudget.tier);
  if (lastPropTierRef.current !== gpuBudget.tier) {
    lastPropTierRef.current = gpuBudget.tier;
    gpuRef.current = gpuBudget;
  }

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let disposed = false;
    let rafId = 0;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 30);
    camera.position.set(0, 0, 2.75);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const maxDpr = Math.min(window.innerWidth < 768 ? 1.0 : 1.25, gpuRef.current.maxPixelRatio);
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.background = "transparent";
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const qualityController = new AdaptiveQualityController(gpuRef.current.tier);
    let lastAppliedDpr = dpr;
    const unsubQuality = qualityController.subscribe((nextTier) => {
      const nextGpu = GPU_BUDGETS[nextTier];
      gpuRef.current = nextGpu;
      const cap = Math.min(window.innerWidth < 768 ? 1.0 : 1.5, nextGpu.maxPixelRatio);
      const targetDpr = Math.min(window.devicePixelRatio || 1, cap);
      if (Math.abs(targetDpr - lastAppliedDpr) > 0.01) {
        lastAppliedDpr = targetDpr;
        renderer.setPixelRatio(targetDpr);
        renderer.setSize(window.innerWidth, window.innerHeight);
        if (ptMat) ptMat.uniforms.uPixelRatio.value = targetDpr;
      }
    });

    let points: THREE.Points | null = null;
    let ptGeo: THREE.BufferGeometry | null = null;
    let ptMat: THREE.ShaderMaterial | null = null;
    let neuralLines: THREE.LineSegments | null = null;
    let lineGeo: THREE.BufferGeometry | null = null;
    let lineMat: THREE.LineBasicMaterial | null = null;
    let hubInstanced: THREE.InstancedMesh | null = null;
    let hubGeo: THREE.IcosahedronGeometry | null = null;
    let hubMat: THREE.MeshStandardMaterial | null = null;
    let pulseInstanced: THREE.InstancedMesh | null = null;
    let pulseGeo: THREE.SphereGeometry | null = null;
    let pulseMat: THREE.MeshBasicMaterial | null = null;
    const edgePairs: [THREE.Vector3, THREE.Vector3][] = [];
    const neuralHubPositions: THREE.Vector3[] = [];
    let cutoutMesh: THREE.Mesh | null = null;
    let cutoutGeo: THREE.PlaneGeometry | null = null;
    let cutoutMat: THREE.ShaderMaterial | null = null;
    let cutoutTex: THREE.Texture | null = null;
    let activeCount = 0;

    // 3D Lighting for sculpted neural hubs & Finale I Monolith shards
    const hemi3d = new THREE.HemisphereLight(0xf8fafc, 0x090b10, 0.9);
    scene.add(hemi3d);
    const key3d = new THREE.DirectionalLight(0xffffff, 2.4);
    key3d.position.set(3.5, 4.2, 4.0);
    scene.add(key3d);
    const verm3d = new THREE.PointLight(0xff3b1d, 4.2, 8.0);
    verm3d.position.set(0.8, 0.2, 1.4);
    scene.add(verm3d);

    // Genuine 3D Finale Monolith Group: 7 brushed-titanium chapter shards spiraling into a glowing vermilion I
    const finaleGroup = new THREE.Group();
    finaleGroup.visible = false;
    scene.add(finaleGroup);
    const monoPillarGeo = new THREE.BoxGeometry(0.055, 0.88, 0.055);
    const monoBarGeo = new THREE.BoxGeometry(0.24, 0.032, 0.06);
    const monoMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1d,
      emissive: 0xff3b1d,
      emissiveIntensity: 1.35,
      metalness: 0.45,
      roughness: 0.22,
    });
    const monoPillar = new THREE.Mesh(monoPillarGeo, monoMat);
    const monoTopBar = new THREE.Mesh(monoBarGeo, monoMat);
    const monoBotBar = new THREE.Mesh(monoBarGeo, monoMat);
    monoTopBar.position.y = 0.44;
    monoBotBar.position.y = -0.44;
    finaleGroup.add(monoPillar, monoTopBar, monoBotBar);

    const shardGeo = new THREE.BoxGeometry(0.32, 0.055, 0.045);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.24,
    });
    const dummyObj = new THREE.Object3D();

    const getTier = (vw: number, maxN: number) => {
      const cores = navigator.hardwareConcurrency || 4;
      if (vw < 640 || cores <= 2) return Math.min(18000, maxN);
      if (vw < 1024 || cores <= 4) return Math.min(32000, maxN);
      return Math.min(48000, maxN);
    };

    Promise.all([
      fetch("/data/portrait-manifest.json").then((r) => r.json()),
      fetch("/data/portrait-particles.bin").then((r) => r.arrayBuffer()),
    ])
      .then(([manifest, buf]) => {
        if (disposed) return;

        const maxCount = manifest.count as number;
        const aspect = (manifest.aspect as number) || 1.04;
        activeCount = getTier(window.innerWidth, maxCount);

        const view = new DataView(buf);
        const pos = new Float32Array(activeCount * 3);
        const neural = new Float32Array(activeCount * 3);
        const hospital = new Float32Array(activeCount * 3);
        const horizon = new Float32Array(activeCount * 3);
        const lums = new Float32Array(activeCount);
        const rands = new Float32Array(activeCount);

        const isDesktop = window.innerWidth >= 1024;
        const scaleY = isDesktop ? 0.94 : 0.66;
        const scaleX = scaleY * aspect;
        const offsetY = isDesktop ? -0.10 : -0.02;

        // Build organic 3D multi-scale cortical/neural topology (24 asymmetric hubs + varying cluster scales)
        const hubCount = 24;
        const hubs: THREE.Vector3[] = Array.from({ length: hubCount }, (_, idx) => {
          const golden = idx * 2.3999632;
          const tNorm = idx / hubCount;
          const radius = 0.22 + Math.pow(tNorm, 0.72) * 0.62;
          return new THREE.Vector3(
            Math.cos(golden) * radius * 0.92,
            Math.sin(golden * 1.35) * radius * 0.72,
            Math.sin(idx * 1.7 + 0.5) * 0.52
          );
        });

        for (let i = 0; i < activeCount; i++) {
          const b = i * 8;
          const x = view.getInt16(b, true) / 32767.0;
          const y = view.getInt16(b + 2, true) / 32767.0;
          const z = view.getInt16(b + 4, true) / 32767.0;
          const lum = view.getUint8(b + 6) / 255.0;
          const rand = view.getUint8(b + 7) / 255.0;

          pos[i * 3] = x * scaleX;
          pos[i * 3 + 1] = y * scaleY + offsetY;
          pos[i * 3 + 2] = z * 0.68;
          lums[i] = lum;
          rands[i] = rand;

          // Target 1: Organic Multi-Scale Neural Topology (nuclei + dendritic filaments)
          const hubIdx = i % hubCount;
          const hub = hubs[hubIdx];
          const nextHub = hubs[(hubIdx + 5) % hubCount];
          const theta = rand * Math.PI * 2 * 7.0;
          const phi = Math.acos(2.0 * ((i * 0.6180339) % 1) - 1.0);
          const hubScale = 0.03 + (hubIdx % 4 === 0 ? 0.26 : 0.14) * Math.pow(rand, 1.9);
          if (i % 5 === 0) {
            // Axonal filament bridge between connected hubs
            const bridgeT = rand;
            neural[i * 3] = hub.x + (nextHub.x - hub.x) * bridgeT + Math.sin(bridgeT * Math.PI) * 0.08;
            neural[i * 3 + 1] = hub.y + (nextHub.y - hub.y) * bridgeT + Math.cos(bridgeT * Math.PI) * 0.06;
            neural[i * 3 + 2] = hub.z + (nextHub.z - hub.z) * bridgeT;
          } else {
            neural[i * 3] = hub.x + Math.sin(phi) * Math.cos(theta) * hubScale;
            neural[i * 3 + 1] = hub.y + Math.sin(phi) * Math.sin(theta) * hubScale;
            neural[i * 3 + 2] = hub.z + Math.cos(phi) * hubScale;
          }

          // Target 1b: 3D Hospital OPD Architectural Point-Cloud (Floor grid, Reception, 3 Bays, Patient Curve)
          const hBucket = i % 10;
          const s1 = ((i * 0.381966) % 1) - 0.5;
          const s2 = ((i * 0.754877) % 1) - 0.5;
          let hx = 0;
          let hy = -0.35;
          let hz = 0;
          if (hBucket < 3) {
            // OPD Floor Grid
            hx = s1 * 2.2;
            hy = -0.45;
            hz = s2 * 1.6;
          } else if (hBucket < 5) {
            // Reception & QR Kiosk (Left)
            hx = -0.78 + s1 * 0.34;
            hy = -0.20 + s2 * 0.42;
            hz = 0.25 + (rand - 0.5) * 0.35;
          } else if (hBucket < 8) {
            // 3 Consultation Bays (Right)
            const bay = hBucket - 5;
            hx = 0.65 + s1 * 0.32;
            hy = -0.15 + s2 * 0.48;
            hz = (bay - 1) * 0.48 + (rand - 0.5) * 0.16;
          } else {
            // Curved Patient Routing Path
            const u = (i / activeCount + rand * 0.1) % 1;
            hx = -0.75 + u * 1.4;
            hy = -0.38 + Math.sin(u * Math.PI) * 0.08;
            hz = Math.sin(u * Math.PI * 1.5) * 0.32;
          }
          // Tilt slightly to match isometric QueueFree3DScene perspective
          hospital[i * 3] = hx * 0.92 + (isDesktop ? -0.25 : 0);
          hospital[i * 3 + 1] = hy + hz * 0.28;
          hospital[i * 3 + 2] = hz * 0.85;

          // Target 2: Closing Motif — Reconnect particles into a calm lower-horizon 'I' / Monogram Beacon
          if (i % 6 === 0) {
            const stemH = ((i / activeCount) - 0.5) * 0.42;
            horizon[i * 3] = (rand - 0.5) * 0.035;
            horizon[i * 3 + 1] = -0.82 + stemH;
            horizon[i * 3 + 2] = -0.35;
          } else {
            const hAngle = (i / activeCount) * Math.PI * 2.0 + rand * 0.35;
            const hRad = 1.4 + (rand - 0.5) * 0.65;
            horizon[i * 3] = Math.cos(hAngle) * hRad * 1.5;
            horizon[i * 3 + 1] = Math.sin(hAngle) * 0.12 - 0.84 + (rand - 0.5) * 0.08;
            horizon[i * 3 + 2] = Math.sin(hAngle) * hRad * 0.55 - 0.5;
          }
        }

        ptGeo = new THREE.BufferGeometry();
        ptGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        ptGeo.setAttribute("aNeural", new THREE.BufferAttribute(neural, 3));
        ptGeo.setAttribute("aHospital", new THREE.BufferAttribute(hospital, 3));
        ptGeo.setAttribute("aHorizon", new THREE.BufferAttribute(horizon, 3));
        ptGeo.setAttribute("aLum", new THREE.BufferAttribute(lums, 1));
        ptGeo.setAttribute("aRand", new THREE.BufferAttribute(rands, 1));

        ptMat = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: { value: 0 },
            uHeroReveal: { value: 0 },
            uDissolve: { value: 0 },
            uNeuralMix: { value: 0 },
            uHospitalMix: { value: 0 },
            uHorizonMix: { value: 0 },
            uTurbulence: { value: 0 },
            uStageDim: { value: 0 },
            uMouse: { value: new THREE.Vector2(99, 99) },
            uPixelRatio: { value: dpr },
            uPointScale: { value: isDesktop ? 1.02 : 1.12 },
          },
        });

        points = new THREE.Points(ptGeo, ptMat);
        scene.add(points);

        // Synaptic edge lines connecting organic neural hubs + sculpted 3D hub nodes + traveling signal pulses
        const edgeVerts: number[] = [];
        for (let a = 0; a < hubCount; a++) {
          neuralHubPositions.push(hubs[a].clone());
          for (let b = a + 1; b < hubCount; b++) {
            if (hubs[a].distanceTo(hubs[b]) < 0.88) {
              edgeVerts.push(hubs[a].x, hubs[a].y, hubs[a].z, hubs[b].x, hubs[b].y, hubs[b].z);
              edgePairs.push([hubs[a].clone(), hubs[b].clone()]);
            }
          }
        }
        lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgeVerts, 3));
        lineMat = new THREE.LineBasicMaterial({
          color: 0xff3b1d,
          transparent: true,
          opacity: 0,
        });
        neuralLines = new THREE.LineSegments(lineGeo, lineMat);
        scene.add(neuralLines);

        hubGeo = new THREE.IcosahedronGeometry(0.028, 1);
        hubMat = new THREE.MeshStandardMaterial({
          color: 0xdbeafe,
          emissive: 0xff3b1d,
          emissiveIntensity: 0.45,
          metalness: 0.72,
          roughness: 0.25,
          transparent: true,
          opacity: 0,
        });
        hubInstanced = new THREE.InstancedMesh(hubGeo, hubMat, hubCount);
        hubInstanced.visible = false;
        scene.add(hubInstanced);

        const pulseCount = Math.min(48, Math.max(12, edgePairs.length));
        pulseGeo = new THREE.SphereGeometry(0.014, 8, 8);
        pulseMat = new THREE.MeshBasicMaterial({
          color: 0xff3b1d,
          transparent: true,
          opacity: 0,
        });
        pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseCount);
        pulseInstanced.visible = false;
        scene.add(pulseInstanced);

        // SDF-dissolved Studio Portrait Cutout (aligned 1:1 with centered Option B)
        const loader = new THREE.TextureLoader();
        cutoutTex = loader.load("/images/portrait-cutout.png");
        cutoutTex.colorSpace = THREE.SRGBColorSpace;
        cutoutGeo = new THREE.PlaneGeometry(scaleX * 2, scaleY * 2);
        cutoutMat = new THREE.ShaderMaterial({
          vertexShader: CUTOUT_VERT,
          fragmentShader: CUTOUT_FRAG,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uMap: { value: cutoutTex },
            uReveal: { value: 0 },
            uDissolveOut: { value: 0 },
          },
        });
        cutoutMesh = new THREE.Mesh(cutoutGeo, cutoutMat);
        cutoutMesh.position.set(0, offsetY, 0.03);
        scene.add(cutoutMesh);
      })
      .catch(() => {});

    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      const cap = Math.min(window.innerWidth < 768 ? 1.0 : 1.5, gpuRef.current.maxPixelRatio);
      const ndpr = Math.min(window.devicePixelRatio || 1, cap);
      lastAppliedDpr = ndpr;
      renderer.setPixelRatio(ndpr);
      renderer.setSize(nw, nh);
      if (ptMat) ptMat.uniforms.uPixelRatio.value = ndpr;
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let frameCount = 0;
    let lastReport = performance.now();
    let lastFrameTime = performance.now();
    let lastPacedMs = 0;

    const tick = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        qualityController.resetClock();
        return;
      }

      const st = stateRef.current;
      const p = st.progress;

      // Suspend persistent particle rendering whenever hidden/inactive (Act III 3D scenes or fully dimmed)
      if ((p >= 0.46 && p <= 0.82) || (st.particleFade ?? 0) >= 0.99) {
        qualityController.resetClock();
        return;
      }

      const minIntervalMs = gpuRef.current.tier === "high" ? 0 : 1000 / 30;
      if (minIntervalMs > 0 && now - lastPacedMs < minIntervalMs - 1) return;
      lastPacedMs = now;

      const workStartMs = performance.now();
      const frameMs = now - lastFrameTime;
      lastFrameTime = now;
      frameCount++;

      const elapsed = clock.getElapsedTime();

      // Map global scroll/playback progress (0..1) to continuous morph & camera states
      const dissolveVal = THREE.MathUtils.clamp((p - 0.015) / 0.10, 0, 1);
      const neuralMix = THREE.MathUtils.smoothstep(p, 0.04, 0.16);
      const hospitalMix = st.hospitalMix ?? 0;
      const horizonMix = THREE.MathUtils.smoothstep(p, 0.78, 0.94);
      const turb =
        Math.sin(THREE.MathUtils.clamp((p - 0.02) / 0.14, 0, 1) * Math.PI) * 0.75 +
        Math.sin(THREE.MathUtils.clamp(hospitalMix, 0, 1) * Math.PI) * 0.55 +
        Math.sin(THREE.MathUtils.clamp((p - 0.76) / 0.18, 0, 1) * Math.PI) * 0.55;

      // Smooth 3D camera path: pull back for Neural Architecture, dive through central hub into Hospital OPD, pull wide for Finale Monolith
      const targetCamZ = 2.75 + neuralMix * 0.42 - hospitalMix * 1.15 + horizonMix * 0.48;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      const safeMX = Math.abs(st.mouseX) > 2 ? 0 : st.mouseX;
      const safeMY = Math.abs(st.mouseY) > 2 ? 0 : st.mouseY;
      camera.position.x += (safeMX * 0.08 - camera.position.x) * 0.06;
      camera.position.y += (safeMY * 0.05 - camera.position.y) * 0.06;
      // Subtle motivated roll during neural-to-hospital camera dive
      camera.rotation.z += (Math.sin(hospitalMix * Math.PI) * 0.045 - camera.rotation.z) * 0.08;

      if (ptMat && points) {
        const stageDim =
          st.particleFade ??
          (THREE.MathUtils.smoothstep(p, 0.24, 0.30) *
            (1 - THREE.MathUtils.smoothstep(p, 0.88, 0.96) * 0.45));
        ptMat.uniforms.uTime.value = elapsed;
        ptMat.uniforms.uHeroReveal.value = st.heroReveal;
        ptMat.uniforms.uDissolve.value = dissolveVal;
        ptMat.uniforms.uNeuralMix.value = neuralMix;
        ptMat.uniforms.uHospitalMix.value = hospitalMix;
        ptMat.uniforms.uHorizonMix.value = horizonMix;
        ptMat.uniforms.uTurbulence.value = turb;
        ptMat.uniforms.uStageDim.value = stageDim;
        ptMat.uniforms.uMouse.value.set(
          Math.abs(st.mouseX) > 2 ? 99 : st.mouseX * 1.2,
          Math.abs(st.mouseY) > 2 ? 99 : st.mouseY * 0.9
        );
        // Slow orbital rotation around its own shifted center once morphed into Neural Network, then center back for Hospital
        const neuralShiftX =
          window.innerWidth >= 1024 ? neuralMix * (1 - hospitalMix) * (1 - horizonMix) * 0.78 : 0;
        // Keep particles completely off when settled Hero is static (prevents cursor scatter over glasses)
        const isSettledHero = p < 0.015 && st.heroReveal >= 0.88;
        points.visible = st.heroReveal > 0.01 && !isSettledHero;
        points.position.x = neuralShiftX;
        points.rotation.y =
          (neuralMix * (1 - hospitalMix) * 0.45 + horizonMix * 0.35) * Math.sin(elapsed * 0.22);
      }

      if (lineMat && neuralLines) {
        const lineAlpha =
          THREE.MathUtils.smoothstep(p, 0.06, 0.14) *
          (1 - THREE.MathUtils.smoothstep(p, 0.32, 0.42)) *
          (1 - hospitalMix);
        lineMat.opacity = lineAlpha * 0.82;
        neuralLines.visible = lineAlpha > 0.005;
        neuralLines.position.x = points?.position.x ?? 0;
        neuralLines.rotation.y = points?.rotation.y ?? 0;

        if (hubInstanced && hubMat && neuralHubPositions.length > 0) {
          hubInstanced.visible = lineAlpha > 0.005;
          hubMat.opacity = lineAlpha * 0.95;
          hubInstanced.position.x = neuralLines.position.x;
          hubInstanced.rotation.y = neuralLines.rotation.y;
          const hubAssemble = THREE.MathUtils.smoothstep(p, 0.05, 0.18);
          for (let i = 0; i < neuralHubPositions.length; i++) {
            const hp = neuralHubPositions[i];
            const s = (0.65 + (i % 3) * 0.32) * hubAssemble * (1 + Math.sin(elapsed * 2.4 + i) * 0.12);
            dummyObj.position.copy(hp).multiplyScalar(0.35 + hubAssemble * 0.65);
            dummyObj.scale.setScalar(s);
            dummyObj.rotation.set(elapsed * 0.25 + i, elapsed * 0.35, 0);
            dummyObj.updateMatrix();
            hubInstanced.setMatrixAt(i, dummyObj.matrix);
          }
          hubInstanced.instanceMatrix.needsUpdate = true;
        }

        if (pulseInstanced && pulseMat && edgePairs.length > 0) {
          pulseInstanced.visible = lineAlpha > 0.01;
          pulseMat.opacity = lineAlpha * 0.95;
          pulseInstanced.position.x = neuralLines.position.x;
          pulseInstanced.rotation.y = neuralLines.rotation.y;
          for (let i = 0; i < pulseInstanced.count; i++) {
            const [a, b] = edgePairs[i % edgePairs.length];
            const u = (elapsed * (0.42 + (i % 5) * 0.08) + i * 0.17) % 1;
            dummyObj.position.lerpVectors(a, b, u);
            dummyObj.scale.setScalar(0.85 + Math.sin(u * Math.PI) * 0.9);
            dummyObj.rotation.set(0, 0, 0);
            dummyObj.updateMatrix();
            pulseInstanced.setMatrixAt(i, dummyObj.matrix);
          }
          pulseInstanced.instanceMatrix.needsUpdate = true;
        }
      }

      // Keep 3D monolith hidden so the exact DOM vermilion I glyph owns the Finale identity loop (zero duplication)
      finaleGroup.visible = false;

      if (cutoutMat && cutoutMesh) {
        const revealVal = THREE.MathUtils.clamp((st.heroReveal - 0.56) / 0.42, 0, 1);
        cutoutMat.uniforms.uReveal.value = revealVal;
        cutoutMat.uniforms.uDissolveOut.value = dissolveVal;
        cutoutMesh.visible = revealVal > 0.005 && dissolveVal < 0.99;
      }

      if (ptGeo && activeCount > 0) {
        ptGeo.setDrawRange(0, Math.round(activeCount * gpuRef.current.particleScale));
      }

      renderer.render(scene, camera);
      const workMs = performance.now() - workStartMs;
      qualityController.sampleWorkDuration(workMs, now, frameMs, minIntervalMs > 0);
      recordRenderedFrame(workMs, now);

      if (now - lastReport >= 350) {
        const fps = Math.round((frameCount * 1000) / (now - lastReport));
        onMetricsRef.current?.({
          fps,
          frameMs: Math.round(frameMs * 10) / 10,
          drawCalls: renderer.info.render.calls,
          particles: Math.round(activeCount * gpuRef.current.particleScale),
        });
        frameCount = 0;
        lastReport = now;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      unsubQuality();
      ptGeo?.dispose();
      ptMat?.dispose();
      lineGeo?.dispose();
      lineMat?.dispose();
      hubGeo?.dispose();
      hubMat?.dispose();
      pulseGeo?.dispose();
      pulseMat?.dispose();
      monoPillarGeo.dispose();
      monoBarGeo.dispose();
      monoMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      cutoutGeo?.dispose();
      cutoutMat?.dispose();
      cutoutTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [stateRef]);

  return <div ref={hostRef} className="pointer-events-none fixed inset-0 z-[1]" aria-hidden="true" />;
}
