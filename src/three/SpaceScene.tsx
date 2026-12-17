/**
 * SpaceScene — the planet behind the "In Orbit" chapter.
 *
 * Plain Three.js (no react-three-fiber): one renderer, one RAF loop,
 * everything procedural (canvas texture planet, ring bands, an
 * instanced asteroid belt, star points, seven small "project moons").
 * This module is lazy-loaded by SpaceChapter only when the section is
 * near the viewport, so Three.js stays out of the main bundle.
 *
 * Performance rules:
 *  - pixel ratio capped (1.5 desktop / 1.15 small or low-power)
 *  - asteroid/star counts cut on small screens and weak devices
 *  - RAF pauses when the canvas is off-screen or the tab is hidden
 *  - prefers-reduced-motion renders a single static frame
 *  - full dispose (geometries, materials, textures, renderer) on unmount
 *
 * Scroll choreography is driven from outside: SpaceChapter writes the
 * section's scroll progress (0..1) and the active project index into
 * refs; this scene eases toward them every frame (camera dolly-in,
 * planet rotation, ring tilt, active moon highlight).
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface SpaceSceneProps {
  progressRef: { current: number };
  activeRef: { current: number };
  reducedMotion: boolean;
  onFail: () => void;
}

/** Moon colours, one per project in SpaceChapter's ORBIT_PROJECTS order. */
const MOON_COLORS = [
  '#D99A2B', // NeighborMart — brand amber
  '#7fb069', // PaperPilot — paper green
  '#4fb0c6', // SmileCare Dental — clinic teal-blue
  '#e8ab3d', // Target Reviews Scraper — warm gold
  '#9fd8c9', // HomeSplit — mint
  '#ffb3cd', // Umar's World — city pink (matches its nav pill)
  '#c9b8ff', // RIUS Adventure — game violet
];

/** Deterministic pseudo-random so the planet looks the same every visit. */
function seeded(seedStart: number) {
  let s = seedStart;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Procedural planet skin: deep-teal bands, amber-lit landmass speckle. */
function makePlanetTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seeded(4472);

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#0e3a34');
  base.addColorStop(0.35, '#0b4f45');
  base.addColorStop(0.55, '#083830');
  base.addColorStop(0.8, '#0d463c');
  base.addColorStop(1, '#072a25');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Soft horizontal weather bands.
  for (let i = 0; i < 46; i++) {
    const y = rand() * h;
    const bandH = 6 + rand() * 34;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(159,216,201,${0.03 + rand() * 0.07})`
      : `rgba(3,20,17,${0.05 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(w / 2, y, w * 0.62, bandH, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Landmass clusters: warm amber-green blobs with soft edges.
  for (let c = 0; c < 26; c++) {
    const cx = rand() * w;
    const cy = h * 0.14 + rand() * h * 0.72;
    const blobs = 8 + Math.floor(rand() * 14);
    for (let b = 0; b < blobs; b++) {
      const bx = cx + (rand() - 0.5) * 150;
      const by = cy + (rand() - 0.5) * 70;
      const r = 8 + rand() * 34;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      const warm = rand() > 0.45;
      g.addColorStop(
        0,
        warm
          ? `rgba(217,154,43,${0.16 + rand() * 0.2})`
          : `rgba(127,176,105,${0.14 + rand() * 0.18})`,
      );
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine speckle so the surface never looks airbrushed-flat.
  for (let i = 0; i < 5200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(255,240,200,${0.03 + rand() * 0.08})`
        : `rgba(0,0,0,${0.04 + rand() * 0.09})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function SpaceScene({
  progressRef,
  activeRef,
  reducedMotion,
  onFail,
}: SpaceSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isSmall = window.innerWidth < 768;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowPower =
      isSmall ||
      (nav.hardwareConcurrency ?? 8) <= 4 ||
      (nav.deviceMemory ?? 8) <= 4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowPower,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFail();
      return;
    }
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, lowPower ? 1.15 : 1.5),
    );
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 0.55, 9.4);

    // ---- lights ---------------------------------------------------------
    scene.add(new THREE.AmbientLight(0xbfd8d0, 0.5));
    const sun = new THREE.DirectionalLight(0xffe3b3, 2.6);
    sun.position.set(6, 3.5, 5);
    scene.add(sun);
    const fill = new THREE.PointLight(0x2e8f7a, 30, 40);
    fill.position.set(-7, -3, 4);
    scene.add(fill);

    // ---- planet group ---------------------------------------------------
    const group = new THREE.Group();
    scene.add(group);

    const planetTex = makePlanetTexture();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, lowPower ? 40 : 64, lowPower ? 28 : 44),
      new THREE.MeshStandardMaterial({
        map: planetTex,
        roughness: 0.82,
        metalness: 0.05,
        emissive: 0x06231e,
        emissiveIntensity: 0.55,
      }),
    );
    planet.rotation.z = 0.18;
    group.add(planet);

    // Atmosphere rim (fresnel shell, teal melting into amber).
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.72, 48, 32),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float rim = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
            vec3 col = mix(vec3(0.16, 0.62, 0.52), vec3(0.85, 0.60, 0.17), 0.38);
            gl_FragColor = vec4(col, 1.0) * rim * 1.15;
          }`,
      }),
    );
    group.add(atmosphere);

    // ---- orbital rings --------------------------------------------------
    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(-1.18, 0, 0.32);
    group.add(ringGroup);

    const ringBands: Array<[number, number, string, number]> = [
      [2.02, 2.2, '#D99A2B', 0.5],
      [2.26, 2.62, '#e8dcc0', 0.34],
      [2.68, 2.78, '#9fd8c9', 0.4],
      [2.86, 3.22, '#D99A2B', 0.2],
      [3.3, 3.42, '#ffffff', 0.14],
    ];
    for (const [inner, outer, color, opacity] of ringBands) {
      const band = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, lowPower ? 72 : 128),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ringGroup.add(band);
    }

    // Thin orbit guide lines at other inclinations.
    const orbitLine = (radius: number, color: string, opacity: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
      );
      return line;
    };
    const orbitA = orbitLine(2.95, '#D99A2B', 0.35);
    orbitA.rotation.set(-1.35, 0.2, -0.15);
    group.add(orbitA);
    const orbitB = orbitLine(3.7, '#9fd8c9', 0.2);
    orbitB.rotation.set(-0.9, -0.3, 0.5);
    group.add(orbitB);

    // ---- seven project moons ---------------------------------------------
    const moonsGroup = new THREE.Group();
    moonsGroup.rotation.copy(ringGroup.rotation);
    group.add(moonsGroup);
    const moons: THREE.Mesh[] = [];
    MOON_COLORS.forEach((color, i) => {
      const angle = (i / MOON_COLORS.length) * Math.PI * 2 + 0.6;
      const radius = 2.52 + (i % 3) * 0.34;
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.085 + (i % 3) * 0.022, 20, 14),
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.45,
          emissive: color,
          emissiveIntensity: 0.35,
        }),
      );
      moon.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      moonsGroup.add(moon);
      moons.push(moon);
    });

    // ---- asteroid belt ----------------------------------------------------
    const rand = seeded(20261218);
    const asteroidCount = lowPower ? 55 : 150;
    const asteroids = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({
        color: 0x9a8668,
        roughness: 1,
        flatShading: true,
      }),
      asteroidCount,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < asteroidCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 3.55 + rand() * 1.35;
      dummy.position.set(
        Math.cos(angle) * radius,
        (rand() - 0.5) * 0.55,
        Math.sin(angle) * radius,
      );
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      const s = 0.35 + rand() * 1.1;
      dummy.scale.set(s, s * (0.6 + rand() * 0.7), s);
      dummy.updateMatrix();
      asteroids.setMatrixAt(i, dummy.matrix);
    }
    asteroids.instanceMatrix.needsUpdate = true;
    const belt = new THREE.Group();
    belt.rotation.set(-0.32, 0, 0.14);
    belt.add(asteroids);
    group.add(belt);

    // ---- stars -------------------------------------------------------------
    const starCount = lowPower ? 320 : 900;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffe3b3'),
      new THREE.Color('#9fd8c9'),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 15 + rand() * 18;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = -Math.abs(r * Math.cos(phi)) - 4;
      const c = palette[Math.floor(rand() * palette.length)];
      const dim = 0.35 + rand() * 0.65;
      starCol[i * 3] = c.r * dim;
      starCol[i * 3 + 1] = c.g * dim;
      starCol[i * 3 + 2] = c.b * dim;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.055,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    scene.add(stars);

    // ---- layout / resize ---------------------------------------------------
    let targetGroupX = 1.55;
    let targetGroupY = -0.28;
    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (camera.aspect > 1.15) {
        // Desktop: planet right-of-centre, text owns the left.
        targetGroupX = 1.6;
        targetGroupY = -0.3;
        group.scale.setScalar(1);
      } else if (camera.aspect > 0.8) {
        targetGroupX = 0.9;
        targetGroupY = 0.55;
        group.scale.setScalar(0.9);
      } else {
        // Portrait phones: planet up top, card below.
        targetGroupX = 0.65;
        targetGroupY = 1.05;
        group.scale.setScalar(0.68);
      }
      if (reducedMotion) renderFrame(0, true);
    };

    // ---- animation ----------------------------------------------------------
    let smoothProgress = progressRef.current;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    const clock = new THREE.Clock();

    const renderFrame = (elapsed: number, snap = false) => {
      const target = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      smoothProgress = snap
        ? target
        : smoothProgress + (target - smoothProgress) * 0.065;
      const p = smoothProgress;

      smoothPointerX += (pointerX - smoothPointerX) * 0.04;
      smoothPointerY += (pointerY - smoothPointerY) * 0.04;

      group.position.x += (targetGroupX - group.position.x) * (snap ? 1 : 0.08);
      group.position.y += (targetGroupY - group.position.y) * (snap ? 1 : 0.08);
      group.rotation.z = -0.06 + p * 0.17;
      group.rotation.y = -0.25 + p * 0.55;

      planet.rotation.y = elapsed * 0.045 + p * 2.6;
      atmosphere.rotation.y = planet.rotation.y * 0.6;
      ringGroup.rotation.z = 0.32 + p * 0.5 + elapsed * 0.012;
      moonsGroup.rotation.z = elapsed * 0.05 + p * 1.9;
      belt.rotation.y = elapsed * 0.02 + p * 0.8;
      stars.rotation.z = elapsed * 0.004;

      // Active project moon swells and glows; the rest settle back.
      moons.forEach((moon, i) => {
        const mat = moon.material as THREE.MeshStandardMaterial;
        const isActive = i === activeRef.current;
        const targetScale = isActive ? 1.85 : 1;
        const next = moon.scale.x + (targetScale - moon.scale.x) * (snap ? 1 : 0.09);
        moon.scale.setScalar(next);
        mat.emissiveIntensity +=
          ((isActive ? 1.15 : 0.35) - mat.emissiveIntensity) * (snap ? 1 : 0.09);
      });

      camera.position.z = 9.4 - p * 2.15;
      camera.position.x = smoothPointerX * 0.45;
      camera.position.y = 0.55 - p * 0.75 + smoothPointerY * 0.3;
      camera.lookAt(group.position.x * 0.55, group.position.y * 0.6, 0);

      renderer.render(scene, camera);
      if (!renderer.domElement.dataset.spaceReady) {
        renderer.domElement.dataset.spaceReady = 'true';
      }
    };

    let raf = 0;
    let running = false;
    let visible = false;
    const loop = () => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      renderFrame(clock.getElapsedTime());
    };
    const start = () => {
      if (running || reducedMotion) return;
      running = true;
      clock.start();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible && !document.hidden) start();
        else stop();
      },
      { threshold: 0.02 },
    );
    io.observe(host);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onPointer = (e: PointerEvent) => {
      if (lowPower) return;
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();
    if (reducedMotion) renderFrame(0, true);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = (mesh as THREE.Mesh).material as
          | THREE.Material
          | THREE.Material[]
          | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      planetTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // Refs are stable by design; the scene is built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />;
}
