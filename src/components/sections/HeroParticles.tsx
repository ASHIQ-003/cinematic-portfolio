"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface HeroParticlesProps {
  assemblyProgressRef: React.MutableRefObject<number>;
  scrollScatterRef: React.MutableRefObject<number>;
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aLum;
  attribute float aRand;

  uniform float uTime;
  uniform float uAssembly;
  uniform float uScrollScatter;
  uniform vec2 uMouse;
  uniform float uPixelRatio;
  uniform float uPointScale;

  varying float vLum;
  varying float vAlpha;

  // Deterministic pseudo-random direction per particle
  vec3 scatterDir(float r) {
    float a = r * 6.2831853 * 7.0;
    float b = fract(r * 13.37) * 3.1415926 - 1.5707963;
    return normalize(vec3(cos(a) * cos(b), sin(b) * 0.85 + 0.15, sin(a) * cos(b)));
  }

  void main() {
    float r = aRand;
    vec3 target = position;

    // 0.0 -> 0.65: Particles spiral in from scattered deep space into Ashiq's facial sculpture
    // 0.65 -> 1.0: Particles settle cleanly as the crisp studio photograph emerges 1:1 over them
    float assembleT = clamp(uAssembly / 0.68, 0.0, 1.0);
    float localAssemble = smoothstep(r * 0.28, 1.0, assembleT * 1.28);
    float invLocal = 1.0 - localAssemble;

    vec3 dir = scatterDir(r);
    float assembleRadius = (1.15 + fract(r * 31.7) * 1.95) * invLocal * invLocal;
    float arcAngle = invLocal * (1.8 + r * 2.2);
    vec3 arcOffset = vec3(
      cos(r * 18.0 + arcAngle) * invLocal * 0.48,
      sin(r * 23.0 + arcAngle) * invLocal * 0.36,
      sin(r * 11.0 + arcAngle * 0.5) * invLocal * 1.05
    );

    vec3 pos = target + dir * assembleRadius + arcOffset;

    // Living organic breathing & harmonic wave drift
    float phase = r * 6.2831853;
    float breath = sin(uTime * 1.45 + target.x * 2.4 + phase) * 0.0065 * localAssemble;
    float driftX = cos(uTime * 0.92 + target.y * 3.8 + phase) * 0.005 * localAssemble;
    float driftZ = sin(uTime * 1.15 + target.x * 3.2 - target.y * 2.5 + phase) * 0.014 * localAssemble;
    pos.x += driftX;
    pos.y += breath;
    pos.z += driftZ;

    // Traveling subtle silver sheen wave across the sculpture
    float sheen = smoothstep(0.35, 0.0, abs(sin(uTime * 0.55 - target.y * 1.35 + target.x * 0.6))) * localAssemble;

    // Responsive, silky cursor repulsion + subtle swirl vortex on desktop
    vec2 toMouse = pos.xy - uMouse;
    float dist = length(toMouse);
    float influence = smoothstep(0.46, 0.0, dist) * (1.0 - uScrollScatter) * localAssemble;
    vec2 pushDir = dist > 0.0001 ? toMouse / dist : vec2(0.0, 1.0);
    vec2 swirlDir = vec2(-pushDir.y, pushDir.x);
    pos.xy += (pushDir * 0.145 + swirlDir * 0.045) * influence;
    pos.z += influence * 0.24;

    // Scroll-driven cinematic explosion / dispersion (deterministic & reversible!)
    float sc = uScrollScatter;
    float scDelay = smoothstep(r * 0.22, 1.0, sc * 1.22);
    float burstDist = (0.55 + fract(r * 47.3) * 2.8) * scDelay;
    pos += dir * burstDist;
    pos.y += scDelay * (0.32 + fract(r * 19.1) * 0.95);
    pos.z += scDelay * (0.45 + (r - 0.5) * 1.6);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Adaptive point sizing
    float baseSize = mix(0.82, 2.75, pow(aLum, 1.35)) + sheen * 0.32;
    float depthFactor = 2.65 / max(-mvPosition.z, 0.8);
    gl_PointSize = clamp(baseSize * uPointScale * uPixelRatio * depthFactor * (1.0 + influence * 0.45 + scDelay * 0.4), 0.9, 6.8);

    // Fade particles cleanly to 0 once studio photo takes focus; re-ignite on cursor hover or scroll explosion
    float photoBlend = smoothstep(0.62, 0.96, uAssembly) * (1.0 - clamp(sc * 4.0, 0.0, 1.0)) * (1.0 - influence);
    vLum = clamp(pow(aLum, 1.12) + sheen * 0.18 + influence * 0.22, 0.0, 1.0);
    vAlpha = mix(0.20, 0.96, vLum) * smoothstep(0.0, 0.18, localAssemble) * (1.0 - photoBlend) * (1.0 - scDelay * 0.72);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vLum;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    // Crisp circular stipple disc
    float circle = 1.0 - smoothstep(0.22, 0.5, d);

    // Cool metallic silver-white palette with rare subtle vermilion energy highlights
    vec3 silver = vec3(0.78, 0.83, 0.92);
    vec3 pureWhite = vec3(1.0, 1.0, 1.0);
    vec3 color = mix(silver, pureWhite, smoothstep(0.22, 0.90, vLum));

    gl_FragColor = vec4(color, circle * vAlpha);
  }
`;

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function HeroParticles({
  assemblyProgressRef,
  scrollScatterRef,
}: HeroParticlesProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!canUseWebGL()) {
      setUseFallback(true);
      return;
    }

    let disposed = false;
    let rafId = 0;
    let inView = true;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 20);
    camera.position.set(0, 0.04, 2.75);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setUseFallback(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const mouseTarget = new THREE.Vector2(99, 99);
    const mouseCurrent = new THREE.Vector2(99, 99);

    let points: THREE.Points | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let photoMesh: THREE.Mesh | null = null;
    let photoGeo: THREE.PlaneGeometry | null = null;
    let photoMat: THREE.MeshBasicMaterial | null = null;
    let photoTex: THREE.Texture | null = null;

    // Lightweight atmospheric star-dust field
    const dustCount = window.innerWidth < 640 ? 220 : 450;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 4.4;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 2.2 - 0.4;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.011,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const getPointScale = (w: number) => {
      if (w < 640) return 1.15;
      if (w < 1024) return 1.08;
      return 1.02;
    };

    const getTierCount = (w: number, maxCount: number) => {
      const cores = navigator.hardwareConcurrency || 4;
      if (w < 640 || cores <= 2) return Math.min(20000, maxCount);
      if (w < 1024 || cores <= 4) return Math.min(38000, maxCount);
      return Math.min(65000, maxCount); // High-FPS optimal GPU sculpture
    };

    // Load binary portrait buffer
    Promise.all([
      fetch("/data/portrait-manifest.json").then((r) => r.json()),
      fetch("/data/portrait-particles.bin").then((r) => r.arrayBuffer()),
    ])
      .then(([manifest, arrayBuffer]) => {
        if (disposed) return;

        const maxCount = manifest.count as number;
        const aspect = (manifest.aspect as number) || 1.04;
        const activeCount = getTierCount(window.innerWidth, maxCount);

        const view = new DataView(arrayBuffer);
        const positions = new Float32Array(activeCount * 3);
        const lums = new Float32Array(activeCount);
        const rands = new Float32Array(activeCount);

        // Frame portrait on the right side rising from lower edge in front of PORTFOLIO
        // Positioned so PORTFOLIO frames cleanly on both left (PORT) and right (IO)
        const isDesktop = window.innerWidth >= 1024;
        const scaleY = isDesktop ? 0.98 : 0.88;
        const scaleX = scaleY * aspect;
        const offsetX = isDesktop ? 0.44 : 0.0;
        const offsetY = isDesktop ? -0.16 : 0.04;

        for (let i = 0; i < activeCount; i++) {
          const byteOffset = i * 8;
          const x = view.getInt16(byteOffset, true) / 32767.0;
          const y = view.getInt16(byteOffset + 2, true) / 32767.0;
          const z = view.getInt16(byteOffset + 4, true) / 32767.0;
          const lum = view.getUint8(byteOffset + 6) / 255.0;
          const rand = view.getUint8(byteOffset + 7) / 255.0;

          positions[i * 3] = x * scaleX + offsetX;
          positions[i * 3 + 1] = y * scaleY + offsetY;
          positions[i * 3 + 2] = z * 0.72;
          lums[i] = lum;
          rands[i] = rand;
        }

        geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("aLum", new THREE.BufferAttribute(lums, 1));
        geometry.setAttribute("aRand", new THREE.BufferAttribute(rands, 1));

        material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uTime: { value: 0 },
            uAssembly: { value: assemblyProgressRef.current },
            uScrollScatter: { value: scrollScatterRef.current },
            uMouse: { value: new THREE.Vector2(99, 99) },
            uPixelRatio: { value: dpr },
            uPointScale: { value: getPointScale(window.innerWidth) },
          },
        });

        points = new THREE.Points(geometry, material);
        scene.add(points);

        // Pixel-exact RGBA studio portrait plane with REAL alpha occlusion (no AdditiveBlending bleed-through)
        const texLoader = new THREE.TextureLoader();
        photoTex = texLoader.load("/images/portrait-cutout.png");
        photoTex.colorSpace = THREE.SRGBColorSpace;
        photoGeo = new THREE.PlaneGeometry(scaleX * 2, scaleY * 2);
        photoMat = new THREE.MeshBasicMaterial({
          map: photoTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.NormalBlending,
        });
        photoMesh = new THREE.Mesh(photoGeo, photoMat);
        photoMesh.position.set(offsetX, offsetY, 0.02);
        scene.add(photoMesh);
      })
      .catch(() => {
        if (!disposed) setUseFallback(true);
      });

    // Pointer interaction (desktop / fine pointer only)
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      // Map NDC roughly to portrait plane coordinates at camera z=2.75
      mouseTarget.set(nx * 1.15 * camera.aspect, ny * 0.96);
    };
    const onPointerLeave = () => {
      mouseTarget.set(99, 99);
    };

    if (isFinePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      container.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const newDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(newDpr);
      renderer.setSize(w, h);
      if (material) {
        material.uniforms.uPixelRatio.value = newDpr;
        material.uniforms.uPointScale.value = getPointScale(w);
      }
    };
    window.addEventListener("resize", onResize);

    // Pause rendering when hero leaves viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    const clock = new THREE.Clock();

    const renderLoop = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderLoop);

      if (!inView || document.hidden) return;

      const elapsed = clock.getElapsedTime();
      mouseCurrent.lerp(mouseTarget, 0.08);

      // Gentle ambient dust rotation
      dustPoints.rotation.y = elapsed * 0.025;
      dustPoints.rotation.x = Math.sin(elapsed * 0.14) * 0.04;

      if (material && points) {
        const asm = assemblyProgressRef.current;
        material.uniforms.uTime.value = elapsed;
        material.uniforms.uAssembly.value = asm;
        material.uniforms.uScrollScatter.value = scrollScatterRef.current;
        material.uniforms.uMouse.value.copy(mouseCurrent);

        // Subtle camera pullback during final reveal
        camera.position.z = 2.95 - 0.2 * Math.min(1, Math.max(0, asm));

        // 0.0 -> 0.65: particles assemble from void; 0.65 -> 1.0: crisp opaque RGBA portrait emerges in front of PORTFOLIO
        if (photoMat) {
          const photoIn = Math.min(1, Math.max(0, (asm - 0.60) / 0.36));
          const scrollHide = 1 - Math.min(1, scrollScatterRef.current * 3.5);
          photoMat.opacity = photoIn * scrollHide;
        }

        // Subtle head/camera parallax following cursor
        if (isFinePointer && mouseTarget.x < 10) {
          const targetRotY = mouseCurrent.x * 0.045;
          const targetRotX = -mouseCurrent.y * 0.032;
          points.rotation.y += (targetRotY - points.rotation.y) * 0.05;
          points.rotation.x += (targetRotX - points.rotation.x) * 0.05;
        } else {
          points.rotation.y += (0 - points.rotation.y) * 0.04;
          points.rotation.x += (0 - points.rotation.x) * 0.04;
        }
        if (photoMesh) {
          photoMesh.rotation.copy(points.rotation);
        }
      }

      renderer.render(scene, camera);
    };

    renderLoop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      if (isFinePointer) {
        window.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerleave", onPointerLeave);
      }
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (photoGeo) photoGeo.dispose();
      if (photoMat) photoMat.dispose();
      if (photoTex) photoTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [assemblyProgressRef, scrollScatterRef]);

  if (useFallback) {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/portrait-fallback.webp"
          alt="Stippled monochrome portrait of Ashiq Rahman S"
          className="h-[72svh] w-auto max-w-[92vw] object-contain opacity-90 mix-blend-screen"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive GPU particle portrait of Ashiq Rahman S"
      role="img"
      className="absolute inset-0 h-full w-full"
    />
  );
}
