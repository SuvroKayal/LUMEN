import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import GateSymbolSvg from './GateSymbolSvg';
import {
  makeCircularPlatformTopTexture,
  makeFloorCircuitTexture,
  makeGateFaceTexture,
  makeGlowSpriteTexture,
  makeSegmentedGlowBandTexture,
} from './scene3dTextures';

function createRoundedRectShape(width, height, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createPerimeterLine(width, height, radius, zOffset, color, opacity = 0.95) {
  const pts = [];
  const shape = createRoundedRectShape(width, height, radius);
  const spaced = shape.getSpacedPoints(72);
  for (let i = 0; i < spaced.length; i += 1) {
    pts.push(new THREE.Vector3(spaced[i].x, spaced[i].y, zOffset));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineLoop(geom, mat);
}

function detectWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

const FALLBACK_GATES = [
  { id: 'and', label: 'AND', cls: 'slab-and' },
  { id: 'or', label: 'OR', cls: 'slab-or' },
  { id: 'xor', label: 'XOR', cls: 'slab-xor' },
  { id: 'not', label: 'NOT', cls: 'slab-not' },
];

export default function LogicGateScene3D() {
  const containerRef = useRef(null);
  const [webglReady, setWebglReady] = useState(() => detectWebGL());
  const [hoveredLabel, setHoveredLabel] = useState(null);

  useEffect(() => {
    if (!webglReady) return undefined;
    const container = containerRef.current;
    if (!container) return undefined;

    const reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    const isMobile = window.innerWidth < 720;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.className = 'scene-webgl-canvas';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
    const baseCamPos = isMobile
      ? new THREE.Vector3(0.25, 5.1, 13.8)
      : new THREE.Vector3(0.28, 4.18, 9.85);
    const lookTarget = new THREE.Vector3(0, 0.24, 0.08);
    camera.position.copy(baseCamPos);
    camera.lookAt(lookTarget);

    // Rich cinematic lighting rig
    const hemi = new THREE.HemisphereLight(0x88f4ff, 0x09161a, 1.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(5.5, 9, 6.5);
    scene.add(keyLight);

    const rimLeft = new THREE.PointLight(0x28e2f0, 18, 20);
    rimLeft.position.set(-5.6, 2.6, 2.4);
    scene.add(rimLeft);

    const rimRight = new THREE.PointLight(0xd9ff36, 15, 18);
    rimRight.position.set(5.8, 2.4, 2.0);
    scene.add(rimRight);

    const underLimeLight = new THREE.PointLight(0xd9ff36, 30, 13, 1.25);
    underLimeLight.position.set(0, -0.65, 0.15);
    scene.add(underLimeLight);

    // Disposable resource registry
    const disposables = [];
    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    const glowLimeTex = track(makeGlowSpriteTexture('rgba(217,255,54,1)', 'rgba(217,255,54,0.38)'));
    const glowTealTex = track(makeGlowSpriteTexture('rgba(64,232,248,0.95)', 'rgba(32,160,180,0.3)'));

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // ---------- 1. REFLECTIVE CIRCUIT FLOOR & ORBITAL ENERGY RINGS ----------
    const floorGroup = new THREE.Group();
    floorGroup.position.y = -1.2;
    worldGroup.add(floorGroup);

    let isDark = document.documentElement.dataset.theme === 'dark';
    const floorTexDark = track(makeFloorCircuitTexture(true));
    const floorTexLight = track(makeFloorCircuitTexture(false));

    const floorPlaneGeo = track(new THREE.PlaneGeometry(13.5, 11.5));
    const floorMat = track(
      new THREE.MeshBasicMaterial({
        map: isDark ? floorTexDark : floorTexLight,
        transparent: true,
        opacity: isDark ? 0.92 : 0.78,
        depthWrite: false,
      })
    );
    const floorPlane = new THREE.Mesh(floorPlaneGeo, floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorGroup.add(floorPlane);

    // Soft bright lime floor pool directly beneath the central platform
    const poolMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(6.8, 6.2)),
      track(
        new THREE.MeshBasicMaterial({
          map: glowLimeTex,
          transparent: true,
          opacity: isDark ? 0.62 : 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.y = 0.02;
    floorGroup.add(poolMesh);

    // Concentric glowing 3D orbital rings
    const outerRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.85, 0.018, 12, 120)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xd9ff36,
          transparent: true,
          opacity: isDark ? 0.62 : 0.42,
        })
      )
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.06;
    floorGroup.add(outerRing);

    const midRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.65, 0.014, 12, 96)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x30d8e8,
          transparent: true,
          opacity: isDark ? 0.38 : 0.28,
        })
      )
    );
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 0.08;
    floorGroup.add(midRing);

    const sweepArc = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.85, 0.042, 12, 48, Math.PI * 0.42)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xd9ff36,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    sweepArc.rotation.x = Math.PI / 2;
    sweepArc.position.y = 0.09;
    floorGroup.add(sweepArc);

    // ---------- 2. CENTRAL FLOATING CIRCULAR 3D "LUMEN" GLASS & METAL PEDESTAL ----------
    const platformGroup = new THREE.Group();
    platformGroup.position.set(0.06, 0.18, -0.06);
    platformGroup.rotation.y = -0.18;
    platformGroup.scale.setScalar(1.06);
    platformGroup.userData = { id: 'all', label: 'LUMEN PLATFORM' };
    worldGroup.add(platformGroup);

    const cylMetalMat = (color, metalness = 0.88, roughness = 0.22) =>
      track(
        new THREE.MeshPhysicalMaterial({
          color,
          emissive: 0x061a20,
          emissiveIntensity: 0.45,
          metalness,
          roughness,
          clearcoat: 1,
          clearcoatRoughness: 0.12,
        })
      );

    // Wide stepped lower base cylinder
    const baseDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.94, 2.08, 0.26, 64)),
      cylMetalMat(0x0a1c22, 0.9, 0.24)
    );
    baseDisc.position.y = -0.58;
    platformGroup.add(baseDisc);

    // Bright Electric Lime outer ring around lower base
    const baseLimeRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.02, 0.032, 16, 96)),
      track(new THREE.MeshBasicMaterial({ color: 0xd9ff36 }))
    );
    baseLimeRing.rotation.x = Math.PI / 2;
    baseLimeRing.position.y = -0.45;
    platformGroup.add(baseLimeRing);

    // Lower segmented glowing lime glass energy band
    const segBandTex = track(makeSegmentedGlowBandTexture());
    const segBandMat = track(
      new THREE.MeshBasicMaterial({
        map: segBandTex,
        transparent: true,
        opacity: 0.98,
      })
    );
    const glowCyl1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.86, 1.88, 0.18, 64, 1, true)),
      segBandMat
    );
    glowCyl1.position.y = -0.34;
    platformGroup.add(glowCyl1);

    // Mid brushed dark-teal titanium architectural ring
    const midDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.78, 1.86, 0.28, 64)),
      cylMetalMat(0x102d35, 0.92, 0.18)
    );
    midDisc.position.y = -0.11;
    platformGroup.add(midDisc);

    // Upper vivid glowing Electric Lime ring band (blazing light between layers!)
    const upperGlowBand = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.72, 1.74, 0.13, 64, 1, true)),
      track(new THREE.MeshBasicMaterial({ color: 0xd9ff36 }))
    );
    upperGlowBand.position.y = 0.09;
    platformGroup.add(upperGlowBand);

    // Upper thick beveled dark obsidian glass slab
    const topDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.62, 1.7, 0.2, 64)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: 0x0a1c22,
          emissive: 0x081e24,
          emissiveIntensity: 0.5,
          metalness: 0.65,
          roughness: 0.1,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
        })
      )
    );
    topDisc.position.y = 0.26;
    platformGroup.add(topDisc);

    // Bright glowing rim torus encircling the top glass edge
    const topRimTorus = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.62, 0.024, 16, 96)),
      track(new THREE.MeshBasicMaterial({ color: 0xd9ff36 }))
    );
    topRimTorus.rotation.x = Math.PI / 2;
    topRimTorus.position.y = 0.36;
    platformGroup.add(topRimTorus);

    // Inner recessed crisp glow torus
    const innerRimTorus = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.42, 0.014, 12, 96)),
      track(new THREE.MeshBasicMaterial({ color: 0xd9ff36, transparent: true, opacity: 0.85 }))
    );
    innerRimTorus.rotation.x = Math.PI / 2;
    innerRimTorus.position.y = 0.366;
    platformGroup.add(innerRimTorus);

    // Razor-sharp circular top glass surface displaying large white "LUMEN"
    const platformTopTex = track(makeCircularPlatformTopTexture());
    const topFaceGeo = track(new THREE.CircleGeometry(1.59, 64));
    const topFaceMat = track(
      new THREE.MeshBasicMaterial({
        map: platformTopTex,
        transparent: true,
      })
    );
    const topFace = new THREE.Mesh(topFaceGeo, topFaceMat);
    topFace.rotation.x = -Math.PI / 2;
    topFace.position.y = 0.368;
    platformGroup.add(topFace);

    // Soft glowing Electric Lime under-halo radiating onto the reflective floor
    const platHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowLimeTex,
          transparent: true,
          opacity: isDark ? 0.78 : 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    platHalo.scale.set(5.8, 2.7, 1);
    platHalo.position.set(0, -0.72, 0);
    platformGroup.add(platHalo);

    // Tag all platform children for raycasting
    platformGroup.traverse((c) => {
      c.userData = { id: 'all', label: 'LUMEN PLATFORM' };
    });

    // ---------- 3. FOUR LARGE, THICK, ANGLED 3D GLASS LOGIC GATES ----------
    // Arranged cleanly AROUND the central LUMEN platform — NOT blocking the center!
    const gateSpecs = [
      {
        id: 'and',
        type: 'AND',
        pos: new THREE.Vector3(-3.35, 1.02, -0.78),
        rot: new THREE.Euler(-0.04, 0.62, -0.02),
        scale: 1.08,
        phase: 0,
        speed: 0.95,
      },
      {
        id: 'or',
        type: 'OR',
        pos: new THREE.Vector3(-0.35, 2.18, -2.85),
        rot: new THREE.Euler(0.08, -0.26, 0.01),
        scale: 1.02,
        phase: 1.6,
        speed: 0.82,
      },
      {
        id: 'xor',
        type: 'XOR',
        pos: new THREE.Vector3(3.48, 0.84, 0.35),
        rot: new THREE.Euler(-0.06, -0.62, 0.02),
        scale: 1.1,
        phase: 3.1,
        speed: 0.9,
      },
      {
        id: 'not',
        type: 'NOT',
        pos: new THREE.Vector3(-1.82, -0.28, 2.95),
        rot: new THREE.Euler(-0.1, 0.48, 0.02),
        scale: 1.06,
        phase: 4.5,
        speed: 1.05,
      },
    ];

    const gateMeshes = [];
    const interactiveObjects = [platformGroup];
    const gateW = 2.08;
    const gateH = 1.42;
    const gateDepth = 0.36;

    const gateBodyGeo = track(
      new THREE.ExtrudeGeometry(createRoundedRectShape(gateW, gateH, 0.16), {
        depth: gateDepth,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.045,
        bevelSegments: 4,
        curveSegments: 16,
      })
    );
    gateBodyGeo.center();

    const gateFaceGeo = track(new THREE.PlaneGeometry(gateW - 0.06, gateH - 0.06));

    gateSpecs.forEach((spec) => {
      const group = new THREE.Group();
      group.position.copy(spec.pos);
      group.rotation.copy(spec.rot);
      group.scale.setScalar(spec.scale);
      worldGroup.add(group);

      // Thick translucent beveled glass slab body
      const bodyMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x0f2d36,
          emissive: 0x071a20,
          emissiveIntensity: 0.48,
          metalness: 0.58,
          roughness: 0.16,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.94,
        })
      );
      const body = new THREE.Mesh(gateBodyGeo, bodyMat);
      group.add(body);

      // Bright electric-lime glowing rim edge wrapping the back & front edges
      const rimFrontMat = track(new THREE.LineBasicMaterial({ color: 0xd9ff36, transparent: true, opacity: 0.9 }));
      const rimFront = new THREE.LineLoop(
        createPerimeterLine(gateW + 0.05, gateH + 0.05, 0.19, gateDepth / 2 + 0.058, 0xd9ff36).geometry,
        rimFrontMat
      );
      group.add(rimFront);

      const rimBack = new THREE.LineLoop(
        createPerimeterLine(gateW + 0.05, gateH + 0.05, 0.19, -(gateDepth / 2 + 0.058), 0x4ae8f8, 0.65).geometry,
        track(new THREE.LineBasicMaterial({ color: 0x4ae8f8, transparent: true, opacity: 0.62 }))
      );
      group.add(rimBack);

      // Glowing crisp ANSI/IEEE Gate Face Texture (front & subtle rear copy)
      const faceTex = track(makeGateFaceTexture(spec.type));
      const faceMat = track(
        new THREE.MeshBasicMaterial({
          map: faceTex,
          transparent: true,
        })
      );
      const frontFace = new THREE.Mesh(gateFaceGeo, faceMat);
      frontFace.position.z = gateDepth / 2 + 0.059;
      group.add(frontFace);

      // Soft side-halo behind gate slab for cinematic rim lighting
      const halo = new THREE.Sprite(
        track(
          new THREE.SpriteMaterial({
            map: spec.id === 'and' || spec.id === 'not' ? glowTealTex : glowLimeTex,
            transparent: true,
            opacity: isDark ? 0.34 : 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      halo.scale.set(3.4, 2.3, 1);
      halo.position.z = -0.35;
      group.add(halo);

      group.traverse((child) => {
        child.userData = { id: spec.id, label: `${spec.type} GATE` };
      });
      interactiveObjects.push(group);

      gateMeshes.push({
        spec,
        group,
        bodyMat,
        halo,
        rimFrontMat,
      });
    });

    // ---------- 4. 3D GLOWING CIRCUIT TUBES, NODES & TRAVELING SIGNAL ORBS ----------
    const curveDefs = [
      // AND -> central LUMEN platform (left edge)
      {
        gate: 'and',
        points: [
          new THREE.Vector3(-2.45, 0.65, -0.45),
          new THREE.Vector3(-1.95, 0.28, -0.22),
          new THREE.Vector3(-1.62, 0.12, -0.12),
          new THREE.Vector3(-1.42, 0.14, -0.02),
        ],
        speed: 0.46,
      },
      // Wide floor feeder into AND
      {
        gate: 'and',
        points: [
          new THREE.Vector3(-5.8, -1.06, 0.65),
          new THREE.Vector3(-4.4, -1.04, 0.05),
          new THREE.Vector3(-3.85, -0.02, -0.45),
          new THREE.Vector3(-3.65, 0.62, -0.68),
        ],
        speed: 0.36,
      },
      // OR -> central LUMEN platform (rear edge)
      {
        gate: 'or',
        points: [
          new THREE.Vector3(-0.32, 1.44, -2.75),
          new THREE.Vector3(-0.22, 0.72, -2.25),
          new THREE.Vector3(0.0, 0.18, -1.62),
          new THREE.Vector3(0.08, 0.16, -1.24),
        ],
        speed: 0.48,
      },
      // Outer high arc connecting AND -> OR
      {
        gate: 'or',
        points: [
          new THREE.Vector3(-3.12, 1.38, -1.18),
          new THREE.Vector3(-2.45, 1.72, -2.25),
          new THREE.Vector3(-1.55, 2.02, -2.65),
          new THREE.Vector3(-1.12, 2.12, -2.78),
        ],
        speed: 0.33,
      },
      // OR -> XOR outer upper bridge
      {
        gate: 'xor',
        points: [
          new THREE.Vector3(0.55, 2.02, -2.62),
          new THREE.Vector3(1.85, 1.82, -2.02),
          new THREE.Vector3(2.85, 1.45, -1.02),
          new THREE.Vector3(3.25, 1.15, -0.18),
        ],
        speed: 0.35,
      },
      // Central LUMEN platform (right edge) -> XOR
      {
        gate: 'xor',
        points: [
          new THREE.Vector3(1.48, 0.18, 0.02),
          new THREE.Vector3(1.98, 0.18, 0.12),
          new THREE.Vector3(2.38, 0.45, 0.24),
          new THREE.Vector3(2.74, 0.62, 0.28),
        ],
        speed: 0.46,
      },
      // Wide floor output fanning out from XOR
      {
        gate: 'xor',
        points: [
          new THREE.Vector3(3.85, 0.28, 0.65),
          new THREE.Vector3(4.35, -0.84, 1.05),
          new THREE.Vector3(5.2, -1.06, 1.55),
          new THREE.Vector3(6.1, -1.06, 1.55),
        ],
        speed: 0.39,
      },
      // Central LUMEN platform (front-left edge) -> NOT (off-center!)
      {
        gate: 'not',
        points: [
          new THREE.Vector3(-0.62, 0.1, 1.18),
          new THREE.Vector3(-0.98, -0.22, 1.68),
          new THREE.Vector3(-1.26, -0.26, 2.25),
          new THREE.Vector3(-1.42, -0.22, 2.68),
        ],
        speed: 0.5,
      },
      // NOT output sweeping across foreground floor toward XOR
      {
        gate: 'not',
        points: [
          new THREE.Vector3(-0.96, -0.45, 2.85),
          new THREE.Vector3(0.45, -1.06, 2.95),
          new THREE.Vector3(2.25, -1.06, 2.45),
          new THREE.Vector3(3.45, -1.06, 1.25),
        ],
        speed: 0.36,
      },
      // Secondary deep-teal floor feeder into LUMEN platform rear-right
      {
        gate: 'all',
        points: [
          new THREE.Vector3(1.65, -1.06, -3.55),
          new THREE.Vector3(1.25, -1.04, -2.35),
          new THREE.Vector3(1.02, -0.18, -1.65),
          new THREE.Vector3(0.95, 0.12, -1.2),
        ],
        speed: 0.32,
      },
    ];

    const signalOrbs = [];
    const nodeMeshes = [];
    const tubeRecords = [];
    const orbGeo = track(new THREE.SphereGeometry(0.068, 12, 12));
    const nodeGeo = track(new THREE.SphereGeometry(0.095, 16, 16));

    curveDefs.forEach((def, idx) => {
      const curve = new THREE.CatmullRomCurve3(def.points);

      // Crisp luminous core 3D tube
      const coreMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xd9ff36,
          transparent: true,
          opacity: isDark ? 0.88 : 0.74,
        })
      );
      const coreTube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 36, 0.022, 8, false)), coreMat);
      worldGroup.add(coreTube);

      // Soft outer additive glow sleeve
      const sleeveMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xd9ff36,
          transparent: true,
          opacity: isDark ? 0.24 : 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const sleeveTube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 36, 0.056, 8, false)), sleeveMat);
      worldGroup.add(sleeveTube);

      tubeRecords.push({ gate: def.gate, coreMat, sleeveMat });

      // Connection endpoint node spheres
      [def.points[0], def.points[def.points.length - 1]].forEach((pt) => {
        const nodeMat = track(new THREE.MeshBasicMaterial({ color: 0xd9ff36 }));
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        node.position.copy(pt);
        worldGroup.add(node);
        nodeMeshes.push({ gate: def.gate, node, baseScale: 1 });
      });

      // Two traveling glowing signal orbs per 3D pipe
      for (let k = 0; k < 2; k += 1) {
        const orb = new THREE.Mesh(
          orbGeo,
          track(new THREE.MeshBasicMaterial({ color: 0xffffff }))
        );
        const halo = new THREE.Sprite(
          track(
            new THREE.SpriteMaterial({
              map: glowLimeTex,
              transparent: true,
              opacity: 0.95,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        halo.scale.set(0.55, 0.55, 1);
        orb.add(halo);
        worldGroup.add(orb);
        signalOrbs.push({
          gate: def.gate,
          curve,
          orb,
          t: (idx * 0.19 + k * 0.5) % 1,
          speed: def.speed,
        });
      }
    });

    // ---------- 5. SUBTLE FLOATING 3D GLASS ACCENT TILES (pure abstract depth) ----------
    const tileGeo = track(new THREE.BoxGeometry(0.9, 0.62, 0.04));
    const floatingTiles = [
      { pos: new THREE.Vector3(-4.2, 2.25, -2.5), rot: new THREE.Euler(0.15, 0.45, -0.05), phase: 0.4 },
      { pos: new THREE.Vector3(3.95, 2.15, -2.4), rot: new THREE.Euler(-0.1, -0.4, 0.08), phase: 2.1 },
      { pos: new THREE.Vector3(3.55, -0.55, 2.35), rot: new THREE.Euler(0.22, -0.35, -0.06), phase: 3.7 },
    ].map((spec) => {
      const mat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x164652,
          emissive: 0x0c303a,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.35,
          transparent: true,
          opacity: isDark ? 0.36 : 0.18,
        })
      );
      const mesh = new THREE.Mesh(tileGeo, mat);
      mesh.position.copy(spec.pos);
      mesh.rotation.copy(spec.rot);
      worldGroup.add(mesh);
      return { mesh, spec, mat };
    });

    // ---------- 6. AMBIENT 3D DIGITAL PARTICLE FIELD ----------
    const particleCount = isMobile ? 60 : 140;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      pPositions[i * 3] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 1] = (Math.random() - 0.3) * 6.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const pGeom = track(new THREE.BufferGeometry());
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = track(
      new THREE.PointsMaterial({
        size: 0.14,
        map: glowLimeTex,
        transparent: true,
        opacity: isDark ? 0.72 : 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const particles = new THREE.Points(pGeom, pMat);
    worldGroup.add(particles);

    // ---------- THEME SYNC (preserves rich dark-glass contrast & lime glow in Light Mode) ----------
    const applyTheme = () => {
      isDark = document.documentElement.dataset.theme === 'dark';
      floorMat.map = isDark ? floorTexDark : floorTexLight;
      floorMat.opacity = isDark ? 0.92 : 0.84;
      floorMat.needsUpdate = true;
      poolMesh.material.opacity = isDark ? 0.62 : 0.42;
      platHalo.material.opacity = isDark ? 0.55 : 0.42;
      outerRing.material.opacity = isDark ? 0.62 : 0.58;
      midRing.material.opacity = isDark ? 0.38 : 0.38;
      pMat.opacity = isDark ? 0.72 : 0.46;
      floatingTiles.forEach(({ mat }) => {
        mat.opacity = isDark ? 0.36 : 0.34;
      });
      gateMeshes.forEach(({ halo }) => {
        halo.material.opacity = isDark ? 0.34 : 0.32;
      });
      hemi.intensity = isDark ? 1.35 : 1.4;
      underLimeLight.intensity = isDark ? 22 : 24;
    };

    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    applyTheme();

    // ---------- RESIZE, MOUSE PARALLAX & RAYCASTING ----------
    const resize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    const mouseTarget = { x: 0, y: 0 };
    const mouseCurrent = { x: 0, y: 0 };
    const pointerNdc = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();
    let activeId = null;

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      mouseTarget.x = Math.max(-1, Math.min(1, nx));
      mouseTarget.y = Math.max(-1, Math.min(1, ny));
      pointerNdc.set(nx, -ny);
    };

    const onPointerLeave = () => {
      mouseTarget.x = 0;
      mouseTarget.y = 0;
      pointerNdc.set(99, 99);
      activeId = null;
      setHoveredLabel(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerDown = () => {
      if (activeId) {
        setHoveredLabel(activeId === 'all' ? 'ALL GATES' : `${activeId.toUpperCase()} GATE`);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);

    // ---------- ANIMATION LOOP ----------
    const clock = new THREE.Clock();
    let animId = null;
    const tempVec = new THREE.Vector3();

    const renderFrame = (elapsed, delta) => {
      // Smooth mouse parallax camera orbit
      if (!reducedMotion) {
        mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * 0.05;
        mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * 0.05;
      }

      camera.position.x = baseCamPos.x + mouseCurrent.x * 1.15;
      camera.position.y = baseCamPos.y - mouseCurrent.y * 0.52;
      camera.position.z = baseCamPos.z;
      camera.lookAt(lookTarget);

      // Raycast hover detection
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveObjects, true);
      if (hits.length > 0 && hits[0].object.userData?.id) {
        const hitData = hits[0].object.userData;
        activeId = hitData.id;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredLabel(hitData.label);
      } else {
        activeId = null;
        renderer.domElement.style.cursor = 'default';
        setHoveredLabel(null);
      }

      // Slowly rotate the segmented glowing light band around the pedestal
      segBandTex.offset.x = elapsed * 0.04;

      // Floating central LUMEN circular 3D glass pedestal
      platformGroup.position.y = 0.18 + Math.sin(elapsed * 1.15) * 0.09;
      platformGroup.rotation.y = -0.18 + Math.sin(elapsed * 0.42) * 0.055 + mouseCurrent.x * 0.05;
      platformGroup.rotation.x = Math.sin(elapsed * 0.65) * 0.024 - mouseCurrent.y * 0.03;
      underLimeLight.intensity = (isDark ? 32 : 28) + Math.sin(elapsed * 2.2) * 4 + (activeId ? 10 : 0);

      // Rotating orbital sweep arc
      sweepArc.rotation.z = -elapsed * 0.55;
      outerRing.rotation.z = elapsed * 0.08;
      midRing.rotation.z = -elapsed * 0.14;

      // Floating, gently rotating 3D logic gates
      gateMeshes.forEach(({ spec, group, bodyMat, halo, rimFrontMat }) => {
        const isActive = activeId === spec.id || activeId === 'all';
        group.position.y = spec.pos.y + Math.sin(elapsed * spec.speed + spec.phase) * 0.16;
        group.position.z = spec.pos.z + Math.cos(elapsed * (spec.speed * 0.7) + spec.phase) * 0.09;
        group.rotation.y = spec.rot.y + Math.sin(elapsed * 0.55 + spec.phase) * 0.06;
        group.rotation.x = spec.rot.x + Math.cos(elapsed * 0.65 + spec.phase) * 0.035;
        bodyMat.emissiveIntensity = isActive ? 1.15 : 0.48;
        rimFrontMat.opacity = isActive ? 1 : 0.88;
        halo.material.opacity = isActive ? (isDark ? 0.62 : 0.52) : (isDark ? 0.34 : 0.32);
        const targetScale = spec.scale * (isActive ? 1.07 : 1);
        group.scale.lerp(tempVec.set(targetScale, targetScale, targetScale), 0.12);
      });

      // Flowing electric-lime signal orbs along 3D curves
      signalOrbs.forEach((item) => {
        const isFast = activeId === item.gate || activeId === 'all';
        if (!reducedMotion) {
          item.t = (item.t + delta * item.speed * (isFast ? 2.1 : 1)) % 1;
        }
        item.curve.getPointAt(item.t, item.orb.position);
        const pulse = isFast ? 1.38 : 1;
        item.orb.scale.setScalar(pulse);
      });

      // Tube & node glow pulses
      tubeRecords.forEach((rec) => {
        const isLit = activeId === rec.gate || activeId === 'all';
        rec.coreMat.opacity = isLit ? 1 : (isDark ? 0.85 : 0.9);
        rec.sleeveMat.opacity = isLit ? 0.52 : (isDark ? 0.24 : 0.28);
      });

      nodeMeshes.forEach((n, idx) => {
        const isLit = activeId === n.gate || activeId === 'all';
        const pulse = 0.88 + Math.sin(elapsed * 3.8 + idx) * 0.22 + (isLit ? 0.42 : 0);
        n.node.scale.setScalar(pulse);
      });

      // Drifting abstract glass tiles
      floatingTiles.forEach(({ mesh, spec }) => {
        mesh.position.y = spec.pos.y + Math.sin(elapsed * 0.75 + spec.phase) * 0.18;
        mesh.rotation.y = spec.rot.y + Math.sin(elapsed * 0.35 + spec.phase) * 0.08;
      });

      // Gentle drifting particle cloud
      particles.rotation.y = elapsed * 0.03;

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(0.6, 0);
    } else {
      const animate = () => {
        const delta = Math.min(clock.getDelta(), 0.05);
        renderFrame(clock.elapsedTime, delta);
        animId = window.requestAnimationFrame(animate);
      };
      animId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (animId !== null) window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
      themeObserver.disconnect();
      disposables.forEach((res) => res.dispose?.());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglReady]);

  return (
    <div
      ref={containerRef}
      className="logic-scene-root"
      aria-label="Interactive 3D LUMEN floating glass platform surrounded by animated AND, OR, XOR, and NOT logic gates"
    >
      {/* Semantic / accessible fallback when WebGL is unavailable (e.g. jsdom tests) */}
      {!webglReady && (
        <div className="scene-fallback-wrap" aria-hidden="true">
          <div className="lumen-platform-wrap">
            <span className="plat-top-face">
              <span className="plat-wordmark">LUMEN</span>
            </span>
          </div>
          {FALLBACK_GATES.map((gate) => (
            <div key={gate.id} className={`gate-slab-wrap ${gate.cls}`}>
              <div className="slab-face">
                <GateSymbolSvg type={gate.label} />
                <span className="slab-title">{gate.label}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <span className="scene-hint mono" aria-hidden="true">
        {hoveredLabel
          ? `SIGNAL ACTIVE → ${hoveredLabel}`
          : 'MOVE CURSOR • HOVER GATES OR LUMEN'}
      </span>
    </div>
  );
}
