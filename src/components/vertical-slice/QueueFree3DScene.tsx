"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Physically lit 3D Architectural Hospital OPD Environment for QueueFree.
 * Uses Box3 bounding-sphere auto-framing so 100% of the hospital model sits centered
 * inside the viewport with clean margins on both 1920x1080 and 390x844.
 */
export function QueueFree3DScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);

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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const disposables: { dispose: () => void }[] = [];

    // Bright, readable architectural 3-point + hemisphere lighting
    scene.add(new THREE.HemisphereLight(0xf4f6fb, 0x20242e, 1.15));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const activeBayLight = new THREE.PointLight(0xff3b1d, 5.5, 5.5);
    activeBayLight.position.set(2.3, 1.5, 0);
    scene.add(activeBayLight);

    const world = new THREE.Group();
    scene.add(world);

    // Architectural Materials (higher contrast & lighter tones so details pop cleanly)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.62,
      metalness: 0.22,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x353b48,
      roughness: 0.45,
      metalness: 0.2,
    });
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x4b5364,
      roughness: 0.35,
      metalness: 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.55,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1d,
      emissive: 0xff3b1d,
      emissiveIntensity: 0.95,
      roughness: 0.28,
    });
    const patientMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.1,
    });
    const doctorMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.15,
    });
    disposables.push(floorMat, wallMat, deskMat, glassMat, vermilionMat, patientMat, doctorMat);

    // 1. Hospital Floor Slab + Architectural Grid
    const floorGeo = new THREE.BoxGeometry(7.8, 0.16, 5.4);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.08;
    floor.receiveShadow = true;
    world.add(floor);
    const grid = new THREE.GridHelper(7.6, 16, 0x3f4656, 0x222630);
    grid.position.y = 0.008;
    world.add(grid);
    disposables.push(floorGeo);

    // 2. Reception & QR Check-In Desk + Kiosk
    const recGeo = new THREE.BoxGeometry(0.95, 0.78, 2.1);
    const rec = new THREE.Mesh(recGeo, deskMat);
    rec.position.set(-2.7, 0.39, -0.55);
    rec.castShadow = true;
    rec.receiveShadow = true;
    world.add(rec);
    const kioskGeo = new THREE.BoxGeometry(0.2, 1.05, 0.45);
    const kiosk = new THREE.Mesh(kioskGeo, vermilionMat);
    kiosk.position.set(-2.6, 0.525, 0.95);
    kiosk.castShadow = true;
    world.add(kiosk);
    disposables.push(recGeo, kioskGeo);

    // 3. Waiting Lounge Benches
    const benchGeo = new THREE.BoxGeometry(1.6, 0.3, 0.48);
    [-0.85, 0.15, 1.15].forEach((bz) => {
      const bench = new THREE.Mesh(benchGeo, wallMat);
      bench.position.set(-0.6, 0.15, bz);
      bench.castShadow = true;
      bench.receiveShadow = true;
      world.add(bench);
    });
    disposables.push(benchGeo);

    // 4. Three Partitioned Consultation Bays (OPD-01, OPD-02 Active, OPD-03) + Doctor Avatars
    const bayBackGeo = new THREE.BoxGeometry(0.12, 1.25, 1.48);
    const bayGlassGeo = new THREE.BoxGeometry(1.65, 1.0, 0.06);
    const opdDeskGeo = new THREE.BoxGeometry(0.68, 0.52, 0.98);
    const docGeo = new THREE.CapsuleGeometry(0.12, 0.28, 6, 12);

    [-1.65, 0, 1.65].forEach((bz, idx) => {
      const isActive = idx === 1;
      const back = new THREE.Mesh(bayBackGeo, wallMat);
      back.position.set(3.15, 0.625, bz);
      back.castShadow = true;
      world.add(back);

      const divTop = new THREE.Mesh(bayGlassGeo, isActive ? vermilionMat : glassMat);
      divTop.position.set(2.35, 0.5, bz - 0.74);
      world.add(divTop);

      const desk = new THREE.Mesh(opdDeskGeo, isActive ? vermilionMat : deskMat);
      desk.position.set(2.45, 0.26, bz);
      desk.castShadow = true;
      desk.receiveShadow = true;
      world.add(desk);

      const doc = new THREE.Mesh(docGeo, doctorMat);
      doc.position.set(2.85, 0.28, bz);
      doc.castShadow = true;
      world.add(doc);
    });
    disposables.push(bayBackGeo, bayGlassGeo, opdDeskGeo, docGeo);

    // 5. Glowing Floor Routing Track
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.1, 0.03, 0.95),
      new THREE.Vector3(-1.3, 0.03, 0.25),
      new THREE.Vector3(0.4, 0.03, -0.35),
      new THREE.Vector3(1.85, 0.03, 0.0),
    ]);
    const tubeGeo = new THREE.TubeGeometry(pathCurve, 40, 0.03, 8, false);
    const tube = new THREE.Mesh(tubeGeo, vermilionMat);
    world.add(tube);
    disposables.push(tubeGeo);

    // 6. Animated 3D Patient Capsules
    const capsuleGeo = new THREE.CapsuleGeometry(0.12, 0.28, 6, 12);
    const patients = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.Mesh(capsuleGeo, i === 0 ? vermilionMat : patientMat);
      m.castShadow = true;
      world.add(m);
      return m;
    });
    disposables.push(capsuleGeo);

    // Compute exact Box3 framing so 100% of hospital fits cleanly in viewport
    const box = new THREE.Box3().setFromObject(world);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());

    const frameCamera = (vw: number, vh: number) => {
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const minFov = Math.min(vFov, hFov);
      const dist = (sphere.radius / Math.sin(minFov / 2)) * 1.18;
      const dir = new THREE.Vector3(0.58, 0.52, 0.63).normalize();
      camera.position.copy(center).addScaledVector(dir, dist);
      camera.lookAt(center.x, center.y + 0.15, center.z);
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
      patients.forEach((pMesh, idx) => {
        const u = (t * 0.14 + idx * (1 / 6)) % 1;
        const pt = pathCurve.getPointAt(u);
        pMesh.position.set(pt.x, 0.28 + Math.abs(Math.sin(t * 5 + idx)) * 0.03, pt.z);
      });

      world.rotation.y = Math.sin(t * 0.18) * 0.07;
      renderer.render(scene, camera);
    };
    // Render first frame synchronously and reveal after 2 compositor frames so canvas never flashes white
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
      className="h-full w-full"
      aria-label="Physically lit 3D QueueFree hospital OPD environment"
    />
  );
}
