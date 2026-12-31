"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Generates a bright studio HDRI-like environment map via PMREMGenerator
 * so brushed titanium, steel blades, and casings reflect crisp studio lighting.
 */
function createStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b1f29);

  const panelMat1 = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const panel1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), panelMat1);
  panel1.position.set(0, 7, 5);
  panel1.lookAt(0, 0, 0);
  envScene.add(panel1);

  const panelMat2 = new THREE.MeshBasicMaterial({ color: 0xff5a3d });
  const panel2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), panelMat2);
  panel2.position.set(-7, -2, -3);
  panel2.lookAt(0, 0, 0);
  envScene.add(panel2);

  const panelMat3 = new THREE.MeshBasicMaterial({ color: 0xbfe0ff });
  const panel3 = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), panelMat3);
  panel3.position.set(7, 3, -4);
  panel3.lookAt(0, 0, 0);
  envScene.add(panel3);

  const rt = pmrem.fromScene(envScene, 0.04);
  panel1.geometry.dispose();
  panelMat1.dispose();
  panel2.geometry.dispose();
  panelMat2.dispose();
  panel3.geometry.dispose();
  panelMat3.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function TurbofanPBRScene({
  cameraProgress = 0.5,
}: {
  cameraProgress?: number;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(cameraProgress);
  progressRef.current = cameraProgress;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let disposed = false;
    let rafId = 0;

    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 60);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }
    renderer.setClearColor(0x050507, 1);
    renderer.domElement.style.background = "#050507";
    renderer.domElement.style.opacity = "0";
    renderer.domElement.style.transition = "opacity 140ms ease";
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const envTex = createStudioEnv(renderer);
    scene.environment = envTex;

    // Bright 3-Point Studio + Combustor Core Lighting
    scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.9));

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.6);
    fillLight.position.set(-6, 2, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 2.0);
    rimLight.position.set(-5, 4, -6);
    scene.add(rimLight);

    const combustorGlow = new THREE.PointLight(0xff3b1d, 7.5, 5.0);
    combustorGlow.position.set(0, 0, -0.35);
    scene.add(combustorGlow);

    const disposables: { dispose: () => void }[] = [envTex];
    const engine = new THREE.Group();
    scene.add(engine);

    // Brighter Brushed Titanium & Steel PBR Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.74,
      roughness: 0.25,
    });
    const darkCasingMat = new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      metalness: 0.65,
      roughness: 0.34,
      side: THREE.DoubleSide,
    });
    const steelBladeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.82,
      roughness: 0.2,
    });
    const combustorMat = new THREE.MeshStandardMaterial({
      color: 0x4c170e,
      emissive: 0xff3b1d,
      emissiveIntensity: 1.8,
      metalness: 0.35,
      roughness: 0.35,
    });
    const spinnerAccentMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1d,
      metalness: 0.4,
      roughness: 0.3,
    });
    disposables.push(titaniumMat, darkCasingMat, steelBladeMat, combustorMat, spinnerAccentMat);

    // 1. Cutaway Outer Nacelle Casing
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
    engine.add(new THREE.Mesh(nacelleGeo, darkCasingMat));
    disposables.push(nacelleGeo);

    // 2. Central Drive Shaft
    const shaftGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.1, 24);
    shaftGeo.rotateX(Math.PI / 2);
    engine.add(new THREE.Mesh(shaftGeo, titaniumMat));
    disposables.push(shaftGeo);

    // 3. Spinner Nosecone
    const noseProfile = [
      new THREE.Vector2(0.0, 1.98),
      new THREE.Vector2(0.14, 1.75),
      new THREE.Vector2(0.28, 1.42),
      new THREE.Vector2(0.28, 1.32),
    ];
    const noseGeo = new THREE.LatheGeometry(noseProfile, 32);
    noseGeo.rotateX(Math.PI / 2);
    const noseGroup = new THREE.Group();
    noseGroup.add(new THREE.Mesh(noseGeo, titaniumMat));
    const tipBandGeo = new THREE.TorusGeometry(0.16, 0.018, 12, 32);
    const tipBand = new THREE.Mesh(tipBandGeo, spinnerAccentMat);
    tipBand.position.z = 1.72;
    noseGroup.add(tipBand);
    engine.add(noseGroup);
    disposables.push(noseGeo, tipBandGeo);

    // 4. Main Intake Fan (24 pitched twisted airfoil blades)
    const fanGroup = new THREE.Group();
    fanGroup.position.z = 1.28;
    const fanHubGeo = new THREE.CylinderGeometry(0.28, 0.30, 0.22, 32);
    fanHubGeo.rotateX(Math.PI / 2);
    fanGroup.add(new THREE.Mesh(fanHubGeo, titaniumMat));
    const fanBladeGeo = new THREE.BoxGeometry(0.045, 0.76, 0.18);
    fanBladeGeo.translate(0, 0.64, 0);
    for (let i = 0; i < 24; i++) {
      const blade = new THREE.Mesh(fanBladeGeo, steelBladeMat);
      blade.rotation.z = (i / 24) * Math.PI * 2;
      blade.rotation.y = 0.42;
      fanGroup.add(blade);
    }
    engine.add(fanGroup);
    disposables.push(fanHubGeo, fanBladeGeo);

    // 5. Compressor Stages
    const rotors: THREE.Group[] = [fanGroup];
    const compSpecs = [
      { z: 0.72, r: 0.62, hub: 0.25, count: 28 },
      { z: 0.42, r: 0.56, hub: 0.24, count: 32 },
      { z: 0.14, r: 0.50, hub: 0.22, count: 34 },
    ];
    compSpecs.forEach((sp) => {
      const g = new THREE.Group();
      g.position.z = sp.z;
      const hGeo = new THREE.CylinderGeometry(sp.hub, sp.hub, 0.14, 24);
      hGeo.rotateX(Math.PI / 2);
      g.add(new THREE.Mesh(hGeo, titaniumMat));
      const bGeo = new THREE.BoxGeometry(0.026, sp.r - sp.hub, 0.11);
      bGeo.translate(0, sp.hub + (sp.r - sp.hub) / 2, 0);
      for (let i = 0; i < sp.count; i++) {
        const b = new THREE.Mesh(bGeo, steelBladeMat);
        b.rotation.z = (i / sp.count) * Math.PI * 2;
        b.rotation.y = 0.35;
        g.add(b);
      }
      engine.add(g);
      rotors.push(g);
      disposables.push(hGeo, bGeo);
    });

    // 6. Annular Combustion Chamber
    const combGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.52, 32, 1, true, Math.PI * 0.35, Math.PI * 1.4);
    combGeo.rotateX(Math.PI / 2);
    const combMesh = new THREE.Mesh(combGeo, combustorMat);
    combMesh.position.z = -0.35;
    engine.add(combMesh);
    disposables.push(combGeo);

    // 7. Turbine Stages
    const turbSpecs = [
      { z: -0.82, r: 0.58, hub: 0.22, count: 30 },
      { z: -1.16, r: 0.68, hub: 0.23, count: 32 },
    ];
    turbSpecs.forEach((sp) => {
      const g = new THREE.Group();
      g.position.z = sp.z;
      const hGeo = new THREE.CylinderGeometry(sp.hub, sp.hub, 0.14, 24);
      hGeo.rotateX(Math.PI / 2);
      g.add(new THREE.Mesh(hGeo, titaniumMat));
      const bGeo = new THREE.BoxGeometry(0.028, sp.r - sp.hub, 0.12);
      bGeo.translate(0, sp.hub + (sp.r - sp.hub) / 2, 0);
      for (let i = 0; i < sp.count; i++) {
        const b = new THREE.Mesh(bGeo, titaniumMat);
        b.rotation.z = (i / sp.count) * Math.PI * 2;
        b.rotation.y = -0.38;
        g.add(b);
      }
      engine.add(g);
      rotors.push(g);
      disposables.push(hGeo, bGeo);
    });

    // 8. Exhaust Tail Cone
    const tailGeo = new THREE.ConeGeometry(0.24, 0.65, 28);
    tailGeo.rotateX(-Math.PI / 2);
    const tail = new THREE.Mesh(tailGeo, titaniumMat);
    tail.position.z = -1.62;
    engine.add(tail);
    disposables.push(tailGeo);

    // Box3 Auto-Framing: mathematically guarantees centered 100% visibility on every viewport!
    const box = new THREE.Box3().setFromObject(engine);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    let baseDist = 6.0;

    const frameCamera = (vw: number, vh: number) => {
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const minFov = Math.min(vFov, hFov);
      baseDist = (sphere.radius / Math.sin(minFov / 2)) * 1.24;
      const dir = new THREE.Vector3(0.62, 0.24, 0.74).normalize();
      camera.position.copy(center).addScaledVector(dir, baseDist);
      camera.lookAt(center);
    };
    frameCamera(w, h);

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || window.innerWidth;
      const nh = el.clientHeight || window.innerHeight;
      renderer.setSize(nw, nh);
      frameCamera(nw, nh);
    };
    window.addEventListener("resize", onResize);

    let inView = true;
    const obs = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
    });
    obs.observe(el);

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (!inView || document.hidden) return;

      const t = clock.getElapsedTime();
      const cp = progressRef.current;

      // Spin fan, compressor, and turbine stages
      rotors[0].rotation.z = t * 1.4;
      for (let i = 1; i < rotors.length; i++) {
        rotors[i].rotation.z = t * (2.2 + i * 0.45);
      }

      // Exploded-view axial separation driven by scroll progress (cp: 0 -> 1)
      const explode = 0.16 + cp * 0.22;
      noseGroup.position.z = explode * 1.4;
      fanGroup.position.z = 1.28 + explode * 0.9;
      rotors[4].position.z = -0.82 - explode * 0.6;
      rotors[5].position.z = -1.16 - explode * 1.0;
      tail.position.z = -1.62 - explode * 1.3;

      // Smooth motivated 3/4 side-profile orbital camera push-in centered on Box3
      const angle = 0.88 + cp * 0.25 + Math.sin(t * 0.35) * 0.06;
      const dist = baseDist * (1.0 - cp * 0.14);
      camera.position.set(
        center.x + Math.sin(angle) * dist,
        center.y + 0.24 * dist,
        center.z + Math.cos(angle) * dist
      );
      camera.lookAt(center);

      combustorGlow.intensity = 6.5 + Math.sin(t * 6.0) * 1.2;

      renderer.render(scene, camera);
    };
    renderer.render(scene, camera);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!disposed) renderer.domElement.style.opacity = "1";
      });
    });
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="h-full w-full bg-[#050507]"
      aria-label="Physically-based 3D axial turbofan cutaway"
    />
  );
}
